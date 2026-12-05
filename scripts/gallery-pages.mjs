const AUTHOR = 'Clay Seifert';

export function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]);
}

function imageTag(item, attributes = 'loading="lazy"') {
    return `<img src="/portfolio/${item.outName}" alt="${escapeHtml(item.alt)}" width="${item.dims.w}" height="${item.dims.h}" ${attributes}>`;
}

function page(site, { title, description, route, image, type, body }) {
    const isGallery = route === '/gallery.html';
    const url = `${site.url}${route}`;
    const imageUrl = image && `${site.url}/portfolio/${image.outName}`;
    const schema = {
        '@context': 'https://schema.org',
        '@type': type,
        name: title,
        url,
        description,
        primaryImageOfPage: imageUrl,
        isPartOf: { '@type': 'WebSite', name: site.name, url: `${site.url}/` },
        creator: { '@type': 'Person', '@id': 'https://claysbrain.com/#clay', name: AUTHOR },
    };

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="author" content="${AUTHOR}">
    <link rel="canonical" href="${escapeHtml(url)}">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${escapeHtml(url)}">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:site_name" content="${escapeHtml(site.name)}">
    ${imageUrl ? `<meta property="og:image" content="${escapeHtml(imageUrl)}">
    <meta property="og:image:alt" content="${escapeHtml(image.alt)}">
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}">
    <meta name="twitter:image:alt" content="${escapeHtml(image.alt)}">` : ''}
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
    <link rel="stylesheet" href="https://use.typekit.net/tnt2ozq.css">
    <link rel="stylesheet" href="/portfolio/gallery.css">
</head>
<body${isGallery ? ' class="gallery-page"' : ''}>
    <header class="masthead frame">
        ${isGallery ? `<h1 class="signature gallery-title" id="gallery-title"><a href="/">${escapeHtml(site.name)}</a></h1>` : `<a class="signature" href="/">${escapeHtml(site.name)}</a>`}
        <nav aria-label="Site">
            ${isGallery ? '<a href="#archive">Archive <span aria-hidden="true">↓</span></a>' : '<a href="/gallery.html">Gallery</a>'}
            <a href="/">Enter latent space <span aria-hidden="true">↗</span></a>
        </nav>
    </header>
${body}
</body>
</html>
`;
}

function imageTile(item, { hero = false, wide = false } = {}) {
    const classes = ['image-tile', hero && 'image-tile--hero', wide && 'image-tile--wide'].filter(Boolean).join(' ');
    const href = item.route ?? `/portfolio/${item.outName}`;
    return `            <a class="${classes}" href="${href}" aria-label="${escapeHtml(item.title + '. ' + item.alt)}">
                ${imageTag(item, hero ? 'fetchpriority="high"' : 'loading="lazy"')}
                <span class="image-tile-arrow" aria-hidden="true">↗</span>
            </a>`;
}

export function renderGallery(site, selected, archive) {
    const [lead, ...remaining] = selected;
    return page(site, {
        title: `Image Gallery — ${site.name}`,
        description: `Architecture, ecology, and speculative design studies by ${AUTHOR}.`,
        route: '/gallery.html',
        image: lead,
        type: 'CollectionPage',
        body: `    <main>
        <section class="feature-wall" aria-label="Selected studies">
${imageTile(lead, { hero: true })}
${remaining.map((item, index) => imageTile(item, { wide: index >= 4 })).join('\n')}
        </section>
        <section class="archive frame" id="archive" aria-labelledby="archive-title">
            <h2 id="archive-title">Archive</h2>
            <div class="archive-grid">
${archive.map(item => imageTile(item)).join('\n')}
            </div>
        </section>
    </main>
    <footer class="footer frame"><a href="/">Enter latent space <span aria-hidden="true">↗</span></a><a href="#gallery-title">Back to top <span aria-hidden="true">↑</span></a></footer>`,
    });
}

export function renderStudy(site, item, next) {
    return page(site, {
        title: `${item.title} — ${AUTHOR}`,
        description: item.description,
        route: item.route,
        image: item,
        type: 'WebPage',
        body: `    <main class="study frame">
        <div class="study-copy">
            <a class="text-link" href="/gallery.html"><span aria-hidden="true">←</span> Gallery</a>
            <h1>${escapeHtml(item.title)}</h1>
            <p class="study-author">AI-assisted design study by ${AUTHOR}</p>
            <p>${escapeHtml(item.description)}</p>
        </div>
        <figure class="study-figure">
            <a href="/portfolio/${item.outName}" aria-label="View full-size image: ${escapeHtml(item.title)}">
                ${imageTag(item, 'fetchpriority="high"')}
            </a>
            <figcaption>${escapeHtml(item.caption)}</figcaption>
        </figure>
    </main>
    <footer class="footer frame">
        <a href="/gallery.html"><span aria-hidden="true">←</span> All studies</a>
        <a href="${next.route}">${escapeHtml(next.title)} <span aria-hidden="true">→</span></a>
    </footer>`,
    });
}
