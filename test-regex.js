const lines = [
"COMMIT|||3f68034f8622e1ed08a34af0bc1a702efa4b8480|||2026-02-21T21:52:06+01:00|||Improve RAG observability/search UX and purge hidden files",
" README.md                               |  19 ++++++-",
" rag-api/app/db.py                       | 240 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++",
" rag-api/app/embedder.py                 |  10 +++-",
" 15 files changed, 1096 insertions(+), 40 deletions(-)"
];

let currentCommit = null;
const EXTENSION_MAP = { '.md': 'Markdown', '.py': 'Python' };
let repoLanguageCounts = {};

for (const line of lines) {
    if (line.startsWith('COMMIT|||')) {
        currentCommit = { insertions: 0, deletions: 0, filesChanged: 0 };
    } else if (line.includes('files changed') || line.includes('file changed')) {
        const insertionsMatch = line.match(/(\d+)\s+insertion/);
        const deletionsMatch = line.match(/(\d+)\s+deletion/);
        
        if (currentCommit) {
           currentCommit.insertions = insertionsMatch ? parseInt(insertionsMatch[1], 10) : 0;
           currentCommit.deletions = deletionsMatch ? parseInt(deletionsMatch[1], 10) : 0;
        }
    } else if (line.trim().length > 0 && currentCommit && line.includes('|')) {
         const parts = line.split('|');
         if (parts.length >= 2) {
             const filename = parts[0].trim();
             const ext = require('path').extname(filename).toLowerCase();
             if (ext && EXTENSION_MAP[ext]) {
                 repoLanguageCounts[EXTENSION_MAP[ext]] = (repoLanguageCounts[EXTENSION_MAP[ext]] || 0) + 1;
             }
         }
    }
}
console.log(currentCommit, repoLanguageCounts);
