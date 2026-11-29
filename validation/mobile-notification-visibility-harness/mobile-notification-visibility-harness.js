const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "../..");
const src = fs.readFileSync(path.join(root, "frontend/inner/90-notifications.js"), "utf8");
let assertions = 0;
function ok(cond, msg) { assertions++; if (!cond) throw new Error(msg); }
ok(src.includes('document.addEventListener("visibilitychange", refresh, true);'), "visibilitychange hook missing");
ok(src.includes('window.addEventListener("focus", refresh, true);'), "focus hook missing");
ok(src.includes('scheduleVisibleNotificationReadSweep();'), "visible-target sweep missing");
ok(src.includes('window.addEventListener("resize", refreshVisibleTargets, {passive:true});'), "window resize sweep missing");
ok(src.includes('window.addEventListener("orientationchange", refreshVisibleTargets, {passive:true});'), "orientation sweep missing");
ok(src.includes('window.visualViewport.addEventListener("resize", refreshVisibleTargets, {passive:true});'), "visualViewport resize sweep missing");
ok(src.includes('window.visualViewport.addEventListener("scroll", refreshVisibleTargets, {passive:true});'), "visualViewport scroll sweep missing");
ok(src.includes('if (!notificationTargetCurrentlyVisible({publicChat: true})) return;'), "public visibility guard missing");
ok(src.includes('if (!notificationTargetCurrentlyVisible(visibleTarget)) return;'), "private visibility guard missing");
console.log(`KWC_533_MOBILE_NOTIFICATION_VISIBILITY_PASS assertions=${assertions}`);
