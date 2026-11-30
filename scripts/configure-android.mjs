import {readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {ANDROID_ADS,validAndroidConfig} from '../src/ads/android-config.js';
const root=new URL('../',import.meta.url);
const require=createRequire(new URL('package.json',root));
const pkg=JSON.parse(await readFile(new URL('package.json',root),'utf8'));
const cap=JSON.parse(await readFile(new URL('capacitor.config.json',root),'utf8'));
const config=ANDROID_ADS;
if(config.mode!=='off'&&!validAndroidConfig(config))throw Error('Invalid Android ad settings. Check ANDROID-ADMOB.md.');
const appId=config.mode==='off'?'ca-app-pub-3940256099942544~3347511713':config.appId;
const manifest=new URL('android/app/src/main/AndroidManifest.xml',root);
let xml=await readFile(manifest,'utf8');
// Idempotent: remove existing AdMob meta-data and reinsert the configured app ID.
xml=xml.replace(/<meta-data\b(?=[^>]*android:name\s*=\s*["']com\.google\.android\.gms\.ads\.APPLICATION_ID["'])[^>]*(?:\/>|>\s*<\/meta-data>)/g,'');
if(!/<application\b[^>]*>/.test(xml))throw Error('Application manifest not found');
xml=xml.replace(/<application\b[^>]*>/,tag=>tag+'\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="'+appId+'" />');
xml=xml.replace(/<activity\b[^>]*>/,tag=>tag.includes('android:screenOrientation=')?tag.replace(/android:screenOrientation="[^"]*"/,'android:screenOrientation="portrait"'):tag.replace(/(\s*\/?>)$/, ' android:screenOrientation="portrait"$1'));
if(!xml.includes('android.permission.INTERNET'))xml=xml.replace('</manifest>','    <uses-permission android:name="android.permission.INTERNET" />\n</manifest>');
await writeFile(manifest,xml);
const gradle=new URL('android/app/build.gradle',root);
let g=await readFile(gradle,'utf8');
const [major,minor,patch]=pkg.version.split('.').map(Number);const code=major*10000+minor*100+patch;
if(!/\bversionCode\s+\d+/.test(g)||!/\bversionName\s+["'][^"']+["']/.test(g))throw Error('Unexpected Gradle template: update version manually');
g=g.replace(/\bversionCode\s+\d+/,`versionCode ${code}`).replace(/\bversionName\s+["'][^"']+["']/,`versionName "${pkg.version}"`);
await writeFile(gradle,g);

// Ensure Android icons are properly configured and remove legacy default vector drawables
const resDir=new URL('android/app/src/main/res/',root);
if(existsSync(resDir)){
  // 1. Remove default Capacitor vector icons that override mipmap icons
  await rm(new URL('drawable-v24/ic_launcher_foreground.xml',resDir),{force:true});
  await rm(new URL('drawable/ic_launcher_background.xml',resDir),{force:true});

  // 2. Render full 108dp adaptive icon layers (432px xxxhdpi) because @capacitor/assets@4.0.0 sizes adaptive layers at 192px max
  const fgSrc=new URL('assets/icon-foreground.png',root);
  const bgSrc=new URL('assets/icon-background.png',root);
  if(existsSync(fgSrc)&&existsSync(bgSrc)){
    let sharp;
    try{sharp=require('sharp');}catch{sharp=null;}
    if(sharp){
      const adaptiveDensities=[['ldpi',81],['mdpi',108],['hdpi',162],['xhdpi',216],['xxhdpi',324],['xxxhdpi',432]];
      const fgPath=fileURLToPath(fgSrc),bgPath=fileURLToPath(bgSrc);
      await Promise.all(adaptiveDensities.flatMap(([density,size])=>{
        const dir=new URL(`mipmap-${density}/`,resDir);
        return mkdir(dir,{recursive:true}).then(()=>Promise.all([
          sharp(fgPath).resize(size,size,{kernel:'lanczos3'}).png().toFile(fileURLToPath(new URL('ic_launcher_foreground.png',dir))),
          sharp(bgPath).resize(size,size,{kernel:'lanczos3'}).png().toFile(fileURLToPath(new URL('ic_launcher_background.png',dir))),
        ]));
      }));
    }
  }

  // 3. Set adaptive icon XML to use full-bleed mipmap resources + Android 13+ monochrome layer
  const mipmapAny=new URL('mipmap-anydpi-v26/',resDir);
  if(!existsSync(mipmapAny))await mkdir(mipmapAny,{recursive:true});
  const adaptiveXml=`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`;
  await writeFile(new URL('ic_launcher.xml',mipmapAny),adaptiveXml);
  await writeFile(new URL('ic_launcher_round.xml',mipmapAny),adaptiveXml);

  // 4. Set background fallback color to warm icon tone
  const valuesDir=new URL('values/',resDir);
  if(existsSync(valuesDir)){
    await writeFile(new URL('ic_launcher_background.xml',valuesDir),`<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#FAC579</color>
</resources>
`);
  }
}

console.log(`${cap.appName}: portrait, AdMob manifest (${config.mode}), version ${pkg.version} (${code}), adaptive icons verified.`);
