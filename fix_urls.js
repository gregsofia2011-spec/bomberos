import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, 'src');

function walk(dir) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walk(filePath);
    } else if (file.endsWith('.jsx')) {
      let content = fs.readFileSync(filePath, 'utf8');
      
      // Regex to find the broken fetch pattern and fix it
      const newContent = content.replace(/fetch\(\$\{window\.location\.protocol\}\/\/\$\{window\.location\.hostname\}:5000([^'\)]*)'*\)/g, (match, p1) => {
        // Clean up p1 (it might have trailing quotes or other garbage)
        const cleanPath = p1.replace(/['"`]/g, '');
        return `fetch(\`http://\${window.location.hostname}:5000${cleanPath}\`)`;
      });

      if (newContent !== content) {
        fs.writeFileSync(filePath, newContent);
        console.log(`Fixed ${filePath}`);
      }
    }
  });
}

walk(srcDir);
