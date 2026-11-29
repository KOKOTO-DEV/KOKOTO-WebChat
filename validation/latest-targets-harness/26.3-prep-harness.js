const fs=require('fs'), path=require('path');
const root=path.resolve(__dirname,'../..');
let assertions=0;
function check(ok,msg){assertions++; if(!ok) throw new Error(msg)}
const read=r=>fs.readFileSync(path.join(root,r),'utf8');
const prop=(s,k)=>{const m=s.match(new RegExp('^'+k.replace(/\./g,'\\.')+'=(.*)$','m'));return m&&m[1].trim()};

const fabric=read('kwc-platform-fabric/targets/26.3/gradle.properties');
check(prop(fabric,'kwc.minecraft')==='26.3','Fabric MC pin');
check(prop(fabric,'kwc.java')==='25','Fabric Java pin');
check(prop(fabric,'kwc.gradle')==='9.6.0','Fabric Gradle pin');
check(prop(fabric,'kwc.loom')==='1.17.21','Fabric Loom pin');
check(prop(fabric,'kwc.loader')==='0.19.5','Fabric Loader pin');
check(prop(fabric,'kwc.fabric_api')==='0.160.6+26.3','Fabric API pin');
check(read('kwc-platform-fabric/targets/26.3/build.gradle').includes("fabric-loom' version '1.17.21'"),'Fabric build plugin pin');
check(!/TBD|kwc\.prep\.enabled=false/.test(fabric),'Fabric target still prep/placeholder');

const neo=read('kwc-platform-neoforge/targets/26.3/gradle.properties');
check(prop(neo,'kwc.minecraft')==='26.3','NeoForge MC pin');
check(prop(neo,'kwc.java')==='25','NeoForge Java pin');
check(prop(neo,'kwc.gradle')==='9.7.1','NeoForge Gradle pin');
check(prop(neo,'kwc.plugin')==='2.0.147','ModDevGradle pin');
check(prop(neo,'kwc.neoforge')==='26.3.0.1-beta','NeoForge pin');
check(!/TBD|kwc\.prep\.enabled=false/.test(neo),'NeoForge target still prep/placeholder');
check(read('kwc-platform-neoforge/targets/26.3/build.gradle').includes("net.neoforged.moddev' version '2.0.147'"),'NeoForge build plugin pin');

const forgeProps=read('kwc-platform-forge/targets/26.3/gradle.properties');
const forgeBuild=read('kwc-platform-forge/targets/26.3/build.gradle');
const forgeSettings=read('kwc-platform-forge/targets/26.3/settings.gradle');
check(!/TBD|kwc\.prep\.enabled=false|blocked-upstream-forge-pin/.test(forgeProps),'Forge 26.3 still prep/placeholder');
check(forgeBuild.includes("mappings channel:'official', version:'26.3'"),'Forge MC mapping pin');
check(forgeBuild.includes("net.minecraftforge:forge:26.3-66.0.3"),'Forge exact dependency pin');
check(forgeBuild.includes("minecraft_version:'26.3',minecraft_next:'26.4',forge_version:'66.0.3',loader_major:'66'"),'Forge metadata pins');
check(forgeBuild.includes('JavaLanguageVersion.of(25)'),'Forge Java 25 toolchain');
check(forgeSettings.includes("rootProject.name='kwc-forge-26.3'"),'Forge target project identity');
check(!/PREP|preparation/.test(forgeSettings),'Forge settings still marked prep');

const fabAll=read('kwc-platform-fabric/build-all.sh');
const neoAll=read('kwc-platform-neoforge/build-all.sh');
const forgeAll=read('kwc-platform-forge/build-all.sh');
check(/26\.2 26\.3; do/.test(fabAll),'Fabric 26.3 missing from build-all');
check(/ALL 17 TARGETS/.test(fabAll),'Fabric total not 17');
check(/26\.2 26\.3; do/.test(neoAll),'NeoForge 26.3 missing from build-all');
check(/ALL 13 TARGETS/.test(neoAll),'NeoForge total not 13');
check(/26\.2 26\.3; do/.test(forgeAll),'Forge 26.3 missing from build-all');

const forgeAllBat=read('kwc-platform-forge/build-all.bat');
check(/KWC_TOTAL=17/.test(forgeAllBat),'Forge Windows total not 17');
check(/ALL 17 TARGETS BUILT SUCCESSFULLY/.test(forgeAllBat),'Forge Windows success marker not 17');

const release=read('validate-release-windows.bat');
check(release.includes('Bukkit 1 + Fabric 17 + NeoForge 13 + Forge 17 = 48 JARs'),'48-target release banner');
check(release.includes('if "%EXPECTED_JARS%"=="48"'),'48-target full matrix guard');
check(release.includes('Build all 17 Fabric exact-target JARs.'),'Fabric usage count');
check(release.includes('Build all 13 NeoForge exact-target JARs.'),'NeoForge usage count');
check(release.includes('Build all 17 Forge exact-target JARs.'),'Forge usage count');
const forgeStart=release.indexOf(':collectForge');
const forgeCollect=release.slice(forgeStart,release.indexOf(':finalize', forgeStart));
check(forgeCollect.includes('26.3'),'Forge 26.3 missing from release collector');

const progress=read('build-progress-windows.ps1');
check(/FullLabel = 'Forge';\s+Expected = 17/.test(progress),'Forge progress expected count not 17');
check(progress.includes('ALL 17 TARGETS BUILT SUCCESSFULLY'),'Forge progress terminal marker not 17');

console.log(`KWC_263_TARGET_ACTIVATION_PASS assertions=${assertions}`);
