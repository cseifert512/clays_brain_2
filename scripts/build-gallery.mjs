import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { renderGallery, renderStudy } from './gallery-pages.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SELECTIONS_PATH = path.join(ROOT, 'portfolio', 'selections.txt');
const CAPTIONS_PATH = path.join(ROOT, 'portfolio', 'captions.json');
const OVERRIDES_PATH = path.join(ROOT, 'portfolio', 'overrides.json');
const FEATURED_PATH = path.join(ROOT, 'portfolio', 'featured-studies.json');
const STUDIES_DIR = path.join(ROOT, 'public', 'studies');
const OUT_DIR = path.join(ROOT, 'public', 'portfolio');
const GALLERY_PATH = path.join(ROOT, 'public', 'gallery.html');
const SITEMAP_PATH = path.join(ROOT, 'public', 'sitemap.xml');

const SITE_URL = process.env.VITE_BRAND_SITE_URL ?? 'https://claysbrain.com';
const BRAND_SITE_NAME = process.env.VITE_BRAND_SITE_NAME ?? 'Clay Seifert';

const TARGET_MAX_DIM = 1024;
const WEBP_QUALITY = 85;

function slugFromFilename(filename) {
    const base = filename
        .replace(/^512clay_/, '')
        .replace(/\.(png|jpg|jpeg|webp)$/i, '');
    const uuidMatch = base.match(/_([0-9a-f]{8})-[0-9a-f-]+/i);
    const prompt = uuidMatch ? base.slice(0, uuidMatch.index) : base;
    const unique = crypto.createHash('md5').update(filename).digest('hex').slice(0, 8);
    const slug = prompt
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60)
        .replace(/-+$/g, '');
    return `${slug || 'image'}-${unique}`;
}

async function loadJSON(p, fallback) {
    try { return JSON.parse(await fs.readFile(p, 'utf8')); }
    catch { return fallback; }
}

function normalizePath(line) {
    return line.replaceAll('\\', '/');
}

async function main() {
    await fs.mkdir(OUT_DIR, { recursive: true });

    const selectionsRaw = await fs.readFile(SELECTIONS_PATH, 'utf8');
    const selections = selectionsRaw
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .filter((l) => !l.startsWith('#'));

    const captions = await loadJSON(CAPTIONS_PATH, {});
    const overrides = await loadJSON(OVERRIDES_PATH, {});

    const items = [];
    const missing = [];
    const slugToFilename = new Map();

    for (const line of selections) {
        const fullPath = normalizePath(line);
        const filename = path.basename(fullPath);
        const captionFields = { ...(captions[filename] || {}), ...(overrides[filename] || {}) };
        delete captionFields.force;

        if (!captionFields.title || !captionFields.alt || !captionFields.caption) {
            missing.push(filename);
            continue;
        }

        const slug = slugFromFilename(filename);
        const prior = slugToFilename.get(slug);
        if (prior && prior !== filename) {
            throw new Error(`slug collision: "${slug}" for both "${prior}" and "${filename}"`);
        }
        slugToFilename.set(slug, filename);

        const outName = `${slug}.webp`;
        const outPath = path.join(OUT_DIR, outName);

        let dims;
        const stat = await fs.stat(outPath).catch(() => null);
        if (!stat) {
            console.log(`  resize  ${filename} -> ${outName}`);
            const out = await sharp(fullPath)
                .resize(TARGET_MAX_DIM, TARGET_MAX_DIM, { fit: 'inside', withoutEnlargement: true })
                .webp({ quality: WEBP_QUALITY })
                .toFile(outPath);
            dims = { w: out.width, h: out.height };
        } else {
            const meta = await sharp(outPath).metadata();
            dims = { w: meta.width, h: meta.height };
        }

        items.push({ filename, slug, outName, dims, ...captionFields });
    }

    if (missing.length) {
        console.warn(`\n${missing.length} selection(s) missing captions — skipped:`);
        for (const m of missing.slice(0, 10)) console.warn(`  - ${m}`);
        if (missing.length > 10) console.warn(`  ... (${missing.length - 10} more)`);
        console.warn(`Run: npm run caption\n`);
    }

    const featured = JSON.parse(await fs.readFile(FEATURED_PATH, 'utf8'));
    const itemsByImage = new Map(items.map(item => [item.outName, item]));
    const selected = featured.map(({ image, slug, description }) => {
        const item = itemsByImage.get(image);
        if (!item) throw new Error('Featured image is missing from the gallery: ' + image);
        return { ...item, description, slug, route: `/studies/${slug}.html` };
    });
    const featuredImages = new Set(selected.map(item => item.outName));
    const archive = items.filter(item => !featuredImages.has(item.outName));
    const site = { url: SITE_URL, name: BRAND_SITE_NAME };

    await fs.mkdir(STUDIES_DIR, { recursive: true });
    for (const [index, item] of selected.entries()) {
        const next = selected[(index + 1) % selected.length];
        await fs.writeFile(path.join(STUDIES_DIR, item.slug + '.html'), renderStudy(site, item, next));
    }
    await fs.writeFile(GALLERY_PATH, renderGallery(site, selected, archive));
    await writeSitemap([...selected, ...archive], selected);

    console.log(`\nBuilt gallery with ${items.length} items`);
    console.log(`  -> ${path.relative(ROOT, GALLERY_PATH)}`);
    console.log(`  -> ${path.relative(ROOT, SITEMAP_PATH)}`);
    console.log(`  -> ${path.relative(ROOT, OUT_DIR)}/*.webp`);
}

async function writeSitemap(items, selected) {
    const studyEntries = selected.map(item => `    <url>
        <loc>${SITE_URL}${item.route}</loc>
        <image:image>
            <image:loc>${SITE_URL}/portfolio/${item.outName}</image:loc>
        </image:image>
    </url>`).join('\n');
    const imageEntries = items.map((it) => `        <image:image>
            <image:loc>${SITE_URL}/portfolio/${it.outName}</image:loc>
        </image:image>`).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
    <url>
        <loc>${SITE_URL}/</loc>
        <image:image>
            <image:loc>${SITE_URL}/headshot.jpg</image:loc>
        </image:image>
    </url>
    <url>
        <loc>${SITE_URL}/gallery.html</loc>
${imageEntries}
    </url>
${studyEntries}
</urlset>
`;
    await fs.writeFile(SITEMAP_PATH, xml);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
