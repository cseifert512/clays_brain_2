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
<body>
    <header class="masthead frame">
        <a class="signature" href="/">${escapeHtml(site.name)}</a>
        <nav aria-label="Site">
            ${route !== '/gallery.html' ? '<a href="/gallery.html">Gallery</a>\n            ' : ''}<a href="/">Enter latent space <span aria-hidden="true">↗</span></a>
        </nav>
    </header>
${body}
</body>
</html>
`;
}

function card(item, selected) {
    const href = selected ? item.route : `/portfolio/${item.outName}`;
    return `                <figure class="card">
                    <a class="card-link" href="${href}">
                        ${imageTag(item)}
                        <span>${escapeHtml(item.title)}</span>
                    </a>
                    <figcaption>${escapeHtml(item.caption)}</figcaption>
                </figure>`;
}

export function renderGallery(site, selected, archive) {
    const [lead, ...remaining] = selected;
    return page(site, {
        title: `Image Gallery — ${site.name}`,
        description: `Architecture, ecology, and speculative design studies by ${AUTHOR}.`,
        route: '/gallery.html',
        image: lead,
        type: 'CollectionPage',
        body: `    <main class="frame">
        <section class="lead" aria-labelledby="gallery-title">
            <div class="lead-copy">
                <h1 id="gallery-title">Architecture<br>&amp; Ecology</h1>
                <p>AI-assisted design studies by ${AUTHOR}.</p>
                <a class="text-link" href="#selected">Explore the studies <span aria-hidden="true">↓</span></a>
            </div>
            <figure class="lead-figure">
                <a href="${lead.route}">
                    ${imageTag(lead, 'fetchpriority="high"')}
                    <span>${escapeHtml(lead.title)} <span aria-hidden="true">↗</span></span>
                </a>
            </figure>
        </section>

        <section class="gallery-section" id="selected" aria-labelledby="selected-title">
            <h2 id="selected-title">Selected studies</h2>
            <div class="grid selected-grid">
${remaining.map(item => card(item, true)).join('\n')}
            </div>
        </section>

        <section class="gallery-section" id="archive" aria-labelledby="archive-title">
            <h2 id="archive-title">From the archive</h2>
            <div class="grid archive-grid">
${archive.map(item => card(item, false)).join('\n')}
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
