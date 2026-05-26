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
      
      // Fix the specific broken pattern: `http://${window.location.hostname}:5000`/api/...
      content = content.replace(/`http:\/\/\$\{window\.location\.hostname\}:5000`\/api/g, '`http://${window.location.hostname}:5000/api');
      
      // Also handle cases where there are double backticks at the start or end
      content = content.replace(/``http:\/\/\$\{window\.location\.hostname\}:5000/g, '`http://${window.location.hostname}:5000');
      
      // Fix potential broken endings like /api/something'`
      content = content.replace(/\/api\/([^`]*)'`/g, '/api/$1`');
      
      // Ensure the whole fetch URL is correctly wrapped in ONE set of backticks
      // This is a bit complex for a simple replace, but let's try to fix the most common issues.

      fs.writeFileSync(filePath, content);
      console.log(`Final cleanup ${filePath}`);
    }
  });
}

walk(srcDir);
