const fs=require('node:fs');
const js=require('esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false}).outputFiles[0].text;
fs.writeFileSync('index.html',fs.readFileSync('template.html','utf8').replace('/*BUNDLE*/',()=>js+'\n/*'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'*/'));
