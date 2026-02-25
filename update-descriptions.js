try { require('dotenv').config({ path: '.env.local' }); } catch (e) {}
const fs = require('fs');

async function main() {
    const PAT = process.env.GITHUB_PAT || process.env.GITHUB_TOKEN;
    if (!PAT) {
        console.error("Missing GITHUB_PAT in .env.local");
        process.exit(1);
    }

    let cache;
    try {
        const cacheRaw = fs.readFileSync('.github-cache.json', 'utf8');
        cache = JSON.parse(cacheRaw);
    } catch (e) {
        console.error("Could not read .github-cache.json. Please sync the dashboard first.");
        process.exit(1);
    }

    console.log(`Found ${cache.projects.length} projects. Scanning READMEs...`);

    for (const repo of cache.projects) {
        const match = repo.path.match(/github\.com\/([^/]+)\/([^/]+)/);
        if (!match) continue;
        const owner = match[1];
        const name = match[2];

        try {
            // 1. Fetch README
            const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${name}/readme`, {
                headers: {
                    'Authorization': `Bearer ${PAT}`,
                    'Accept': 'application/vnd.github.v3+json'
                }
            });

            if (!readmeRes.ok) {
                console.log(`[SKIP] No README found for ${name}`);
                continue;
            }

            const readmeData = await readmeRes.json();
            const text = Buffer.from(readmeData.content, 'base64').toString('utf-8');

            const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            let firstParagraph = '';
            for (const line of lines) {
                // Ignore headers, html tags, images, links, blockquotes, markdown tables
                if (!line.startsWith('#') && !line.startsWith('<') && !line.startsWith('[') && !line.startsWith('!') && !line.startsWith('>') && !line.startsWith('|') && !line.startsWith('-') && !line.startsWith('*')) {
                    firstParagraph = line;
                    break;
                }
            }

            if (firstParagraph) {
                // clean up markdown links but keep the text
                firstParagraph = firstParagraph.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
                // clean up bold/italics
                firstParagraph = firstParagraph.replace(/[*_]{1,2}(.*?)[*_]{1,2}/g, '$1');

                // truncate safely
                if (firstParagraph.length > 300) {
                    firstParagraph = firstParagraph.substring(0, 300) + '...';
                }

                if (repo.description !== firstParagraph) {
                    console.log(`[UPDATE] ${name} -> "${firstParagraph}"`);
                    const updateRes = await fetch(`https://api.github.com/repos/${owner}/${name}`, {
                        method: 'PATCH',
                        headers: {
                            'Authorization': `Bearer ${PAT}`,
                            'Accept': 'application/vnd.github.v3+json',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            description: firstParagraph
                        })
                    });

                    if (!updateRes.ok) {
                        console.error(`[ERROR] Failed to update ${name}:`, await updateRes.text());
                    }
                } else {
                    console.log(`[OK] ${name} is already up to date.`);
                }
            } else {
                console.log(`[SKIP] No summary extracted for ${name}`);
            }
        } catch (e) {
            console.error(`[ERROR] Exception on ${name}`, e);
        }

        // Sleep 1 second to respect GitHub secondary rate limits
        await new Promise(r => setTimeout(r, 1000));
    }

    console.log("Finished updating repository descriptions!");
}

main();
