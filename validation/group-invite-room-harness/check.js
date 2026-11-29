#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const group = fs.readFileSync(path.join(root, 'frontend/inner/140-group-management.js'), 'utf8');
const multi = fs.readFileSync(path.join(root, 'frontend/inner/115-private-multiwindow.js'), 'utf8');
const rooms = fs.readFileSync(path.join(root, 'frontend/inner/130-group-rooms-archive.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'kwc-standalone-frontend/src/main/resources/standalone/chat.css'), 'utf8');
const template = group.split('\n').find(line => line.includes('wrap.innerHTML = `<div class="kwc-modal kwc-dm-modal kwc-group-modal"'));
assert.ok(template, 'group modal template found');
assert.ok(template.includes('data-kwc-live-conversation="group"'), 'group live pane exists');
const sectionStart = template.indexOf('<section class="kwc-dm-conversation"');
const sectionEnd = template.indexOf('</section>', sectionStart);
const picker = template.indexOf('id="kwc-group-search-panel"');
assert.ok(sectionStart > 0 && picker > sectionStart && picker < sectionEnd, 'picker must be inside active group conversation');
assert.ok(!template.substring(sectionEnd).includes('id="kwc-group-search-panel"'), 'picker must not be a list-level sibling');
assert.ok(group.includes('const conversation = privateLiveConversation("group")'), 'picker resolves live conversation');
assert.ok(!group.includes('syncGroupPlayerSearchPanelSize'), 'remove old list-wide width positioning');
assert.match(group, /if \(invite\) invite\.onclick = event => \{[\s\S]*?event\.stopPropagation\(\);[\s\S]*?inviteToGroupRoom\(\);/, 'invite click never bubbles into list click-away');
assert.ok(group.includes('conversation.addEventListener("click", onGroupInviteClickAway)'), 'child window gets click-away behavior');
assert.ok(group.includes('wrap.addEventListener("click", onGroupInviteClickAway)'), 'single-pane gets click-away behavior');
assert.ok(group.includes('closeGroupPlayerSearch();\n    clearPrivateReply("group")'), 'return to list closes picker');
assert.ok(rooms.includes('if (String(previousRoomId || "") !== roomId) closeGroupPlayerSearch();'), 'room change closes picker');
assert.ok(multi.includes('if (type === "group") closeGroupPlayerSearch();'), 'detached conversation switching closes picker');
assert.match(css, /\.kwc-dm-modal \.kwc-dm-conversation > #kwc-group-search-panel \{[\s\S]*?bottom: auto !important;/, 'picker anchored to room pane');
assert.match(css, /#kwc-group-search-panel \{[\s\S]*?max-height: min\(360px, calc\(100% - 64px\)\)/, 'group search is compact, not stretched');
assert.ok(css.includes('overscroll-behavior: contain'), 'touch scrolling contained');
const openFns = group.substring(group.indexOf('  function groupPlayerSearchPanel() {'), group.indexOf('  function renderGroupPlayers(players) {'));
assert.ok(openFns.includes('function openGroupPlayerSearch'), 'live picker functions extracted');
const clickAway = group.substring(group.indexOf('    const onGroupInviteClickAway = e => {'), group.indexOf('    // In mobile/single-pane', group.indexOf('    const onGroupInviteClickAway = e => {')));

// Execute the actual picker open/close functions against a minimal live room DOM
// stub. This tests behavior independently of browser availability.
const vm = require('node:vm');
const panelClass = new Set(['kwc-hidden']);
const input = {value:'previous query', focus() {this.didFocus = true;}};
const panel = {
  classList: { add(name) { panelClass.add(name); }, remove(name) { panelClass.delete(name); }, contains(name) {return panelClass.has(name);} },
  querySelector(selector) { return selector === '#kwc-group-search' ? input : null; }
};
const room = {querySelector(selector) {return selector === '#kwc-group-search-panel' ? panel : null;}};
const context = {
  state: {groupActiveRoomId:'room-1', groupSearchPanelOpen:false, groupSearchTimer:null},
  privateLiveConversation: () => room,
  renderGroupPlayers: items => assert.ok(Array.isArray(items) && items.length === 0),
  clearTimeout: () => {},
  setTimeout: fn => {fn();return 1;}
};
vm.createContext(context);
vm.runInContext(openFns, context);
context.openGroupPlayerSearch();
assert.equal(context.state.groupSearchPanelOpen, true, 'open marks invite picker active');
assert.equal(panelClass.has('kwc-hidden'), false, 'open displays room-owned picker');
assert.equal(input.value, '', 'open resets search text');
assert.equal(input.didFocus, true, 'open focuses search');
context.closeGroupPlayerSearch();
assert.equal(context.state.groupSearchPanelOpen, false, 'close clears active state');
assert.equal(panelClass.has('kwc-hidden'), true, 'close hides room-owned picker');
context.state.groupActiveRoomId = '';
context.openGroupPlayerSearch();
assert.equal(context.state.groupSearchPanelOpen, false, 'no invitation search when room not selected');

// Validate CSS wrappers and generated embedded bundle elsewhere with --check.
console.log('KWC_540_GROUP_INVITE_PASS checks=25');
