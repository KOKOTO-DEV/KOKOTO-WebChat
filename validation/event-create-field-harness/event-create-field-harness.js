const fs=require('fs'), path=require('path');
const root=path.resolve(__dirname,'../..'); let assertions=0;
function read(rel){return fs.readFileSync(path.join(root,rel),'utf8');}
function check(v,m){assertions++; if(!v) throw new Error('FAIL: '+m);}
function has(t,n,m){check(t.includes(n),m);}
const ui=read('frontend/inner/85-chat-games.js');
const css=read('kwc-standalone-frontend/src/main/resources/standalone/chat.css');
has(css,'.kwc-game-create-form [hidden] { display: none !important; }','event create form preserves hidden fields despite label/grid display rules');
has(ui,'const special = type === "poll" || type === "recruitment";','only poll/recruitment use the special multiline field');
has(ui,'if (specialField) specialField.hidden = !special;','special field visibility follows event type');
has(ui,'type === "recruitment"\n            ? t("game.recruitmentRoles", "Recruitment roles")\n            : ""','recruitment-role label is not used as a fallback for firstcome/lottery');
has(ui,'type === "recruitment"\n            ? t("game.recruitmentRolesHelp"','recruitment help is recruitment-only');
has(ui,'type === "recruitment"\n            ? recruitmentRolesPlaceholderText()','recruitment placeholder is recruitment-only and localized');
has(ui,'if (numberFields) numberFields.hidden = special;','poll/recruitment hide firstcome/lottery numeric fields');
has(ui,'if (autoResponseField) autoResponseField.hidden = !isPoll;','response-count automatic-end control is poll-only');
has(ui,'class="kwc-game-check-option"','event checkbox options use the compact left-aligned control pattern');
has(ui,'class="kwc-game-inline-option kwc-game-poll-max-field"','poll max-selection field uses the left-starting inline layout');
has(ui,'class="kwc-game-auto-response-line"','automatic response-count controls share one responsive condition/value row');
has(ui,'class="kwc-game-inline-option kwc-game-auto-date-field"','automatic end date/time uses the shared responsive condition/value row');
has(css,'.kwc-game-create-form .kwc-game-check-option {','event checkbox layout has a dedicated rule');
has(css,'justify-content: flex-start !important;','checkbox options remain compact and left-aligned');
has(css,'.kwc-game-auto-response-line {\n  width: 100% !important;\n  justify-content: space-between !important;','automatic response row uses the full line with label left and value right');
has(css,'.kwc-game-auto-response-line > .kwc-game-check-option {\n  flex: 1 1 auto !important;\n  align-self: center !important;','automatic response checkbox and label are vertically centered beside the value input');
has(css,'.kwc-game-auto-response-line #kwc-game-auto-response-count {\n  margin-left: auto !important;','automatic response count stays right-aligned');
has(css,'.kwc-game-auto-end-card #kwc-game-auto-response-count {\n  width: 92px !important;','automatic response count keeps the established 92px width');
has(css,'.kwc-game-auto-date-field {\n  width: 100% !important;\n  justify-content: space-between !important;','automatic date row uses left label and right value alignment');
has(css,'width: 184px !important;','automatic end datetime is compacted to 184px');
has(css,'flex: 0 0 184px !important;','automatic end datetime keeps a stable compact width');
has(css,'.kwc-game-auto-date-field #kwc-game-auto-end-at {','automatic end date/time has bounded responsive width');
for(const rel of [
 'kwc-adapter-bluemap/src/main/resources/web/chat.css',
 'kwc-adapter-dynmap/src/main/resources/dynmap/chat.css',
 'kwc-adapter-liveatlas/src/main/resources/liveatlas/chat.css',
 'kwc-adapter-overviewer/src/main/resources/overviewer/chat.css',
 'kwc-adapter-pl3xmap/src/main/resources/pl3xmap/chat.css',
 'kwc-adapter-squaremap/src/main/resources/squaremap/chat.css',
 'kwc-adapter-unmined/src/main/resources/unmined/chat.css',
 'kwc-standalone-frontend/src/main/resources/standalone/chat.css']) {
  has(read(rel),'.kwc-game-create-form [hidden] { display: none !important; }',`${rel} keeps type-specific event fields hidden`);
}
console.log(`KWC_531_EVENT_CREATE_FIELD_PASS assertions=${assertions}`);
