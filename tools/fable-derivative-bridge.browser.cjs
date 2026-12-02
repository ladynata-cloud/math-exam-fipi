const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const patch=path.resolve(__dirname,'..'),site=path.resolve(process.env.MATHEXAM_SITE_ROOT||patch);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const override=new Map([
 ['/trainers/ege-profile-functions.html',path.join(patch,'trainers/ege-profile-functions.html')],
 ['/trainers/ege-profile-derivative.html',path.join(patch,'trainers/ege-profile-derivative.html')],
 ['/assets/learning/fable-derivative-bridge.js',path.join(patch,'assets/learning/fable-derivative-bridge.js')]
]);
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=override.get(pathname)||path.join(site,pathname);if(!path.resolve(file).startsWith(site)&&!path.resolve(file).startsWith(patch)){res.writeHead(403).end();return;}fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(data);});});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1180,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/trainers/ege-profile-derivative.html');const bridge=page.locator('fable-derivative-bridge');await bridge.locator('.act').waitFor();
 assert.equal(await bridge.locator('.choices button').first().isDisabled(),true);await bridge.locator('.act').click();assert.match(await bridge.locator('.first').innerText(),/Δx = 4 − 1 = 3/);await bridge.locator('.act').click();assert.match(await bridge.locator('.second').innerText(),/Δy = 9 − 3 = 6/);
 await bridge.locator('.choices button').nth(0).click();assert.match(await bridge.locator('.feedback').innerText(),/шаг по горизонтали/);await bridge.locator('.choices button').nth(1).click();assert.match(await bridge.locator('.feedback').innerText(),/^Верно/);assert.equal(await bridge.locator('.next:focus').count(),1);
 await bridge.locator('.next').click();assert.match(await bridge.locator('.prompt').innerText(),/\(2; 10\).*\(5; 1\)/);assert.equal(await bridge.locator('.choices button:enabled').count(),3,'independent choices available before hints');
 assert.equal(await bridge.locator('.motion').isHidden(),true);
 await bridge.locator('.choices button').nth(1).click();assert.match(await bridge.locator('.feedback').innerText(),/без знака/);await bridge.locator('.choices button').nth(2).click();assert.match(await bridge.locator('.feedback').innerText(),/−3/);
 assert.match(await bridge.locator('.feedback').innerText(),/после исправления/i);
 assert.equal(await bridge.locator('.act').isHidden(),true);
 await bridge.locator('.next').click();
 assert.equal(await bridge.locator('.choices button:enabled').count(),0,'replay resets guided state');
 await page.setViewportSize({width:360,height:780});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile overflow');assert((await bridge.boundingBox()).width<=360);
 await page.goto(origin+'/trainers/ege-profile-functions.html');const fn=page.locator('fable-derivative-bridge');await fn.locator('.act').waitFor();await fn.locator('.act').focus();await page.keyboard.press('Enter');await page.keyboard.press('Enter');assert.match(await fn.locator('.second').innerText(),/f\(5\) = 26/);await fn.locator('.choices button').nth(2).focus();await page.keyboard.press('Enter');assert.match(await fn.locator('.feedback').innerText(),/сложении/);await fn.locator('.choices button').nth(1).focus();await page.keyboard.press('Enter');await page.keyboard.press('Enter');assert.match(await fn.locator('.prompt').innerText(),/2x² − 3x/);
 assert.equal(await fn.locator('.motion').isHidden(),true);
 assert.equal(await fn.locator('.act').getAttribute('aria-expanded'),'false');
 await fn.locator('.choices button').nth(2).focus();await page.keyboard.press('Enter');
 assert.match(await fn.locator('.feedback').innerText(),/с первой попытки без подсказки/i);
 assert.equal(await fn.locator('.choices button:enabled').count(),0);
 await fn.locator('.next').click();
 await fn.locator('.act').click();await fn.locator('.act').click();
 await fn.locator('.choices button').nth(1).click();await fn.locator('.next').click();
 await fn.locator('.act').click();
 assert.match(await fn.locator('.first').innerText(),/f\(1\) = −1/);
 assert.equal(await fn.locator('.act').getAttribute('aria-expanded'),'true');
 assert(!((await fn.locator('.motion').innerText()).includes('f(4) = 20')));
 await fn.locator('.choices button').nth(1).click();
 await fn.locator('.act').click();
 assert.match(await fn.locator('.second').innerText(),/f\(4\) = 20/);
 assert.equal(await fn.locator('.choices button').nth(1).isDisabled(),true);
 await fn.locator('.choices button').nth(2).click();
 assert.match(await fn.locator('.feedback').innerText(),/с подсказкой/i);
 assert.equal(await fn.locator('.act').isHidden(),true);
 assert.deepEqual(errors,[]);await browser.close();server.close();console.log('PASS: derivative and functions; visible wrong feedback; independent transfer; 360px; keyboard-only path.');
})().catch(error=>{server.close();console.error(error);process.exit(1);});
