document.addEventListener("DOMContentLoaded", () => {
    loadCollections();
});

const GITHUB_API = "https://api.github.com/repos/simmysmart/nojas-creations-website/contents/content/products";

const collectionConfig = {
    signature: { container: "signatureCollection" },
    traditional: { container: "traditionalCollection" },
    ankara: { container: "ankaraCollection" },
    evening: { container: "eveningCollection" },
    bridal: { container: "bridalCollection" },
    agbada: { container: "agbadaCollection" }
};

async function loadCollections() {
    try {
        const res = await fetch(GITHUB_API);
        if (!res.ok) throw new Error("Unable to load products.");
        const files = await res.json();

        const products = [];
        for (const file of files) {
            if (!file.name.endsWith(".md") && !file.name.endsWith(".json")) continue;
            const fileRes = await fetch(file.download_url);
            const text = await fileRes.text();
            const p = parseFrontmatter(text);
            if (p) products.push(formatProduct(p));
        }

        console.log("Published products:", products);

        Object.entries(collectionConfig).forEach(([key, config]) => {
            const list = products.filter(prod => String(prod.collection).toLowerCase() === key);
            renderCollection(config.container, list);
        });

        const latest = [...products].sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0,6);
        renderCollection("latestCollection", latest);

    } catch (e) {
        console.error(e);
        showCollectionError(e.message);
    }
}

function parseFrontmatter(text) {
    // Decap saves: ---\n title: ... \n---\n body
    const match = text.match(/^---\s*([\s\S]*?)\s*---/);
    if (!match) return null;
    const obj = {};
    match[1].split("\n").forEach(line => {
        const idx = line.indexOf(":");
        if (idx === -1) return;
        const k = line.slice(0, idx).trim();
        let v = line.slice(idx+1).trim().replace(/^["']|["']$/g, "");
        obj[k] = v;
    });
    return obj;
}

function formatProduct(p) {
    return {
        id: p.title?.toLowerCase().replace(/\s+/g, "-") || "design",
        name: p.title || p.product_name || "Untitled Design",
        description: p.description || "",
        category: p.category || "",
        collection: p.collection || p.category || "",
        price: Number(p.price) || 0,
        image: getImagePath(p.image || p.photo),
        status: "published",
        created_at: p.date || new Date().toISOString(),
    };
}

function getImagePath(image) {
    if (!image) return "/assets/images/logo.jpg";
    if (image.startsWith("http")) return image;
    if (image.startsWith("/")) return image;
    return "/" + image.replace(/^\//, "");
}

function renderCollection(containerId, products) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!products.length) {
        container.innerHTML = `<div class="collection-empty"><p>No designs available yet.</p></div>`;
        return;
    }
    container.innerHTML = products.map(createProductCard).join("");
}

function createProductCard(product) {
    return `
        <article class="product-card collection-product-card" data-product-id="${product.id}">
            <div class="product-card-image"><img src="${product.image}" alt="${escapeHTML(product.name)}" loading="lazy"></div>
            <div class="product-card-content">
                <h3>${escapeHTML(product.name)}</h3>
                ${product.description ? `<p>${escapeHTML(product.description)}</p>` : ""}
                ${product.price > 0 ? `<span class="product-price">₦${formatPrice(product.price)}</span>` : ""}
                <a href="product-details.html?id=${product.id}" class="product-card-link">View Design</a>
            </div>
        </article>`;
}

function formatPrice(price) { return Number(price).toLocaleString("en-NG"); }
function escapeHTML(v) { return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;"); }
function showCollectionError(message) {
    Object.values(collectionConfig).forEach(config => {
        const c = document.getElementById(config.container);
        if (c) c.innerHTML = `<div class="collection-empty"><p>Unable to load designs.</p></div>`;
    });
    const latest = document.getElementById("latestCollection");
    if (latest) latest.innerHTML = `<div class="collection-empty"><p>Unable to load latest designs.</p></div>`;
}