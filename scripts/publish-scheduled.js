const fs = require('fs');
const path = require('path');

const scheduledDir = path.join(process.cwd(), 'src', 'content', 'scheduled');
const targetDir = path.join(process.cwd(), 'src', 'content', 'zh-CN');
const outputPath = path.join(process.cwd(), '.ouyipc-published.json');

function getShanghaiDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function writeGithubOutput(name, value) {
  if (!process.env.GITHUB_OUTPUT) return;
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`, 'utf8');
}

const today = process.env.PUBLISH_DATE || getShanghaiDate();
const published = [];

if (fs.existsSync(scheduledDir)) {
  for (const file of fs.readdirSync(scheduledDir).sort()) {
    if (!file.endsWith('.json')) continue;
    const srcPath = path.join(scheduledDir, file);
    const data = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
    if (!data.publishDate || data.publishDate > today) continue;
    const slug = data.slug || file.replace(/\.json$/, '');
    const destPath = path.join(targetDir, `${slug}.json`);
    const { publishDate, status, slug: _slug, ...cleanContent } = data;
    fs.writeFileSync(destPath, `${JSON.stringify(cleanContent, null, 2)}\n`, 'utf8');
    fs.unlinkSync(srcPath);
    published.push({ title: cleanContent.metadata?.title || slug, slug, url: `https://ouyipc.com/${slug}/`, publishDate });
  }
}

fs.writeFileSync(outputPath, `${JSON.stringify({ today, published }, null, 2)}\n`, 'utf8');
writeGithubOutput('published', published.length > 0 ? 'true' : 'false');
writeGithubOutput('count', String(published.length));
console.log(`Published ${published.length} ouyipc.com page(s) for ${today}.`);
