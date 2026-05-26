import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, 'src');

function findUsedIcons(content) {
  const matches = content.match(/<([A-Z][a-zA-Z0-9]+)\b/g);
  if (!matches) return [];
  return matches.map(m => m.substring(1));
}

function findImportedIcons(content) {
  const match = content.match(/import\s*\{\s*([^}]+)\s*\}\s*from\s*['"]lucide-react['"]/);
  if (!match) return [];
  return match[1].split(',').map(i => i.trim().split(' as ')[0]);
}

function walk(dir) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walk(filePath);
    } else if (file.endsWith('.jsx')) {
      const content = fs.readFileSync(filePath, 'utf8');
      const used = findUsedIcons(content);
      const imported = findImportedIcons(content);
      
      const missing = used.filter(icon => {
        // Only check icons that look like Lucide icons (usually CamelCase, and not standard HTML tags)
        const commonTags = ['div', 'span', 'h1', 'h2', 'h3', 'h4', 'p', 'button', 'input', 'form', 'label', 'select', 'option', 'textarea', 'img', 'a', 'nav', 'aside', 'header', 'main', 'footer', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr', 'strong', 'em', 'b', 'i', 'canvas', 'svg', 'path', 'rect', 'circle', 'line', 'polyline', 'polygon', 'text', 'g', 'defs', 'clippath', 'lineargradient', 'radialgradient', 'stop', 'use', 'image', 'animate', 'animatetransform', 'animatecolor', 'set', 'filter', 'feoffset', 'fegaussianblur', 'fecolormatrix', 'fecomposite', 'femerge', 'femergenode', 'feflood', 'feturbulence', 'fedisplacementmap', 'fespecularlighting', 'fediffuselighting', 'fepointlight', 'fespotlight', 'fedistantlight', 'fefunca', 'fefuncr', 'fefuncg', 'fefuncb', 'fecomponenttransfer', 'feconvolvematrix', 'fecolormatrix', 'fecomponenttransfer', 'fefuncr', 'fefuncg', 'fefuncb', 'fefunca', 'feconvolvematrix', 'fecolormatrix', 'fegaussianblur', 'femerge', 'femergenode', 'feoffset', 'fespecularlighting', 'fepointlight', 'fespotlight', 'fedistantlight', 'feturbulence', 'fedisplacementmap', 'fecomposite', 'feflood', 'femorphology', 'fetile', 'festitch', 'fecolormatrix', 'fecolormatrix', 'fecolormatrix'];
        const reactComponents = ['Router', 'Routes', 'Route', 'Navigate', 'Link', 'Layout', 'ThemeProvider', 'UIProvider', 'StrictMode', 'App', 'Login', 'Dashboard', 'Historial', 'ReporteDiario', 'LibroNovedades', 'PlanillaIncendio', 'PlanillaPrehospitalaria', 'PlanillaRescateOtros', 'PlanillaServiciosVarios', 'FichaRRHH', 'GestionFuncionarios', 'PerfilFuncionario', 'GestionUnidades', 'GestionOrganismos', 'ReporteDisciplinario', 'GestionInfraestructura', 'Configuracion', 'GestionUsuarios', 'GestionJefesSeccion', 'GestionInventario', 'Auditoria', 'SystemLogs', 'PronosticoClima', 'MapContainer', 'TileLayer', 'Marker', 'Popup', 'WMSTileLayer', 'LayersControl', 'LayersControl.BaseLayer', 'LayersControl.Overlay', 'UIContext.Provider', 'ThemeContext.Provider'];
        
        if (commonTags.includes(icon.toLowerCase())) return false;
        if (reactComponents.includes(icon)) return false;
        if (imported.includes(icon)) return false;
        
        // Handle namespaced components like LayersControl.BaseLayer
        if (icon.includes('.')) return false;
        
        return true;
      });
      
      if (missing.length > 0) {
        console.log(`File: ${filePath}`);
        console.log(`Missing icons: ${missing.join(', ')}`);
      }
    }
  });
}

walk(srcDir);
