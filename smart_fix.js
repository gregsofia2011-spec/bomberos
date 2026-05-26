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
      
      // Fix the specific broken pattern where a backtick exists between 5000 and a variable expansion
      // Example: 5000`${var}  -> 5000${var}
      const newContent = content.replace(/5000`\$\{/g, '5000${');

      if (newContent !== content) {
        fs.writeFileSync(filePath, newContent);
        console.log(`Smart fixed ${filePath}`);
      }
    }
  });
}

walk(srcDir);
