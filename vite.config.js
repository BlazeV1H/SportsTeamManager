import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

// La app usa scripts clásicos para poder abrirse con doble clic (file://).
// Vite los deja intactos en el HTML, así que hay que copiarlos al build.
function copyClassicScripts(outDir) {
    mkdirSync(resolve(outDir, 'js'), { recursive: true });
    readdirSync(resolve('js')).forEach(file => {
        copyFileSync(resolve('js', file), resolve(outDir, 'js', file));
    });
    copyFileSync(resolve('app.js'), resolve(outDir, 'app.js'));
}

export default {
    base: './',
    plugins: [
        {
            name: 'copy-classic-scripts',
            transformIndexHtml(html) {
                return html.replace(/(<link[^>]*rel="stylesheet"[^>]*?)\s+crossorigin/g, '$1');
            },
            closeBundle() {
                copyClassicScripts('dist');
            }
        }
    ]
};
