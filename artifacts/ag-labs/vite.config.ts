import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { studies } from "./src/data/studies";
import { portfolioProjects } from "./src/data/portfolio";
import { portfolioMeta, portfolioSeo } from "./src/data/portfolio-seo";

// Crawlers and social previews need route metadata in the initial HTML.
function portfolioHtml(): Plugin {
  return {
    name: "portfolio-html",
    enforce: "post" as const,
    generateBundle(_options, bundle) {
      const index = bundle["index.html"];
      if (!index || index.type !== "asset" || typeof index.source !== "string") return;
      let html = index.source.replace(/<title>.*?<\/title>/s, `<title>${portfolioSeo.title}</title>`);
      for (const [key, content] of Object.entries(portfolioMeta)) {
        const attribute = key.startsWith("og:") ? "property" : "name";
        const pattern = new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*\/?>`, "g");
        html = html.replace(pattern, `<meta ${attribute}="${key}" content="${content}" />`);
      }
      html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${portfolioSeo.url}" />`);
      html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
      const structuredData = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: portfolioSeo.title,
        description: portfolioSeo.description,
        url: portfolioSeo.url,
        inLanguage: "pt-BR",
        image: portfolioSeo.image,
        author: { "@type": "Person", name: "Antonio Garcia" },
        publisher: { "@type": "Organization", "@id": "https://aglabs.ia.br/#organization", name: "AG LABS" },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: portfolioProjects.map((project, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "CreativeWork",
              name: project.title,
              url: project.url,
              image: new URL(project.image, portfolioSeo.url).href,
              description: project.categoryLabel + " · " + project.format,
            },
          })),
        },
        isPartOf: { "@type": "WebSite", name: "AG LABS", url: "https://lp.aglabs.ia.br/" },
      };
      const projects = portfolioProjects.map((project) =>
        `<li>${project.url ? `<a href="${project.url}">${project.title}</a>` : project.title}${project.study ? ` · <a href="/portfolio/${project.id}">Estudo de caso de ${project.title}</a>` : ""} — ${project.format}</li>`,
      ).join("");
      html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><main><h1>Portfólio AG LABS</h1><p>${portfolioSeo.description}</p><ul>${projects}</ul><a href="/">Conheça a AG LABS</a></main></noscript>`);
      html = html.replace("</head>", '<link rel="preload" as="image" href="/images/hands-globe.webp"></head>');
      html = html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(structuredData)}</script></head>`);
      this.emitFile({ type: "asset", fileName: "portfolio.html", source: html });
      this.emitFile({ type: "asset", fileName: "portfolio/index.html", source: html });
      for (const study of studies) {
        const url = new URL(study.path, portfolioSeo.url).href;
        const image = new URL(study.cover, url).href;
        const title = study.title + " — " + study.topic + " | AG LABS";
        const data = {
          "@context": "https://schema.org", "@type": "Article", headline: title,
          url, image, description: study.summary,
          inLanguage: "pt-BR", articleSection: study.topic,
          about: { "@type": "SoftwareApplication", name: study.title, url: study.url },
          author: structuredData.publisher, isPartOf: { "@type": "CollectionPage", url: portfolioSeo.url },
        };
        const source = html
          .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,
            `<script type="application/ld+json">${JSON.stringify(data)}</script>`)
          .replace(/<noscript>[\s\S]*?<\/noscript>/,
            `<noscript><main><h1>${title}</h1><p>${study.summary}</p><h2>${study.headline}</h2><p>${study.challenge}</p><p>${study.solution}</p><p>${study.design}</p><h2>${study.outcome}</h2><p>${study.result}</p>${study.faq.map(([q,a]) => `<h3>${q}</h3><p>${a}</p>`).join("")}<a href="${study.url}">Conhecer ${study.title}</a> · <a href="/portfolio">Portfólio</a></main></noscript>`)
          .replace('property="og:type" content="website"', 'property="og:type" content="article"')
          .replaceAll(portfolioSeo.image, image)
          .replaceAll(portfolioSeo.imageAlt, "Página inicial do " + study.title)
          .replaceAll(portfolioSeo.title, title)
          .replaceAll(portfolioSeo.description, study.summary)
          .replace('rel="canonical" href="' + portfolioSeo.url, 'rel="canonical" href="' + url)
          .replace('property="og:url" content="' + portfolioSeo.url, 'property="og:url" content="' + url)
          .replace('/images/hands-globe.webp', study.cover)
          .replace('content="1200"', 'content="1440"')
          .replace('content="630"', 'content="900"');
        for (const suffix of [".html", "/index.html"]) {
          this.emitFile({ type: "asset", fileName: study.path.slice(1) + suffix, source });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), portfolioHtml()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
  },
});
