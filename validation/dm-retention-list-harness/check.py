#!/usr/bin/env python3
"""KWC 5.4.0 CP4n: execute Java DM listing SQL against temporary SQLite.
No production data are read, modified, or migrated.
"""
from __future__ import annotations
import ast
import pathlib
import re
import sqlite3

root = pathlib.Path(__file__).resolve().parents[2]
src = (root / 'kwc-core/src/main/java/dev/kokoto/webchat/DirectMessageStore.java').read_text(encoding='utf-8')
checks = 0

def check(value, message):
    global checks
    checks += 1
    if not value:
        raise AssertionError(message)

def java_sql(start_marker):
    idx = src.index(start_marker)
    beginning = src.index('String sql = ', idx) + len('String sql = ')
    tail = src[beginning:src.index(';', beginning)]
    parts = re.findall(r'"(?:\\.|[^"\\])*"', tail)
    check(bool(parts), 'SQL fragments found: ' + start_marker)
    sql = ''.join(ast.literal_eval(p) for p in parts)
    if 'visibleFilter' in tail:
        # The Java expression contains a nonliteral SQL fragment between quoted strings.
        visible_filter = "hidden=0 AND id NOT IN (SELECT message_id FROM dm_message_state WHERE user_uuid=? AND hidden=1)"
        check('AND  ORDER BY' in sql, 'variable concatenation position located')
        sql = sql.replace('AND  ORDER BY', 'AND ' + visible_filter + ' ORDER BY', 1)
    return sql

list_sql = java_sql('public synchronized List<DirectMessageThread> listThreadsPage(')
admin_sql = java_sql('public synchronized List<String> adminThreadSummaries(')
check('t.retention_exempt AS retention_exempt' in list_sql, 'regular DM listing selects retention exemption')
check(admin_sql.count('t.retention_exempt') == 2, 'admin query has one projection plus one GROUP BY; no duplicate projection')
check('t.retention_exempt AS retention_exempt' not in admin_sql, 'admin positional result indices unshifted')

con = sqlite3.connect(':memory:')
con.row_factory = sqlite3.Row
con.executescript('''
CREATE TABLE dm_threads (id TEXT PRIMARY KEY, user_a_uuid TEXT, user_b_uuid TEXT, updated_at INTEGER, locked INTEGER DEFAULT 0, retention_exempt INTEGER DEFAULT 0);
CREATE TABLE dm_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT, sender_uuid TEXT, body TEXT, created_at INTEGER, hidden INTEGER DEFAULT 0);
CREATE TABLE dm_thread_state (thread_id TEXT, user_uuid TEXT, hidden INTEGER DEFAULT 0, last_read_message_id INTEGER DEFAULT 0);
CREATE TABLE dm_message_state (message_id INTEGER, user_uuid TEXT, hidden INTEGER DEFAULT 0);
INSERT INTO dm_threads VALUES ('thread-1', 'alice', 'bob', 1700000000000, 0, 1);
INSERT INTO dm_messages(thread_id,sender_uuid,body,created_at,hidden) VALUES ('thread-1', 'alice', 'hello Bob', 1700000000000, 0);
''')

def visible_threads(user):
    # Placeholder order mirrors the PreparedStatement binds in DirectMessageStore.
    return con.execute(list_sql, (user,user,user,user,user,user,200,0)).fetchall()

for user in ['alice','bob']:
    rows=visible_threads(user)
    check(len(rows)==1, user + ' sees a sent DM in thread list')
    row=rows[0]
    check(row['id']=='thread-1',user+' gets correct thread')
    check(row['last_body']=='hello Bob',user+' gets last message preview')
    check(row['retention_exempt']==1,user+' sees deletion-exemption flag')
rows = con.execute(admin_sql,(200,)).fetchall()
check(len(rows)==1,'admin sees DM summary')
row=rows[0]
check(row[4]==1,'admin message count index 5 correct')
check(row[5]==len('hello Bob'),'admin message bytes length index 6 correct')
check(row[6]==1700000000000,'admin last message time index 7 correct')
check(row[7]==0,'admin locked flag index 8 correct')
check(row[8]==1,'admin retention exempt index 9 correct')
con.execute("UPDATE dm_threads SET retention_exempt=0 WHERE id='thread-1'")
check(visible_threads('alice')[0]['retention_exempt']==0,'exemption flag removal appears in regular thread list')

js=(root/'frontend/inner/110-auth-dm-core.js').read_text(encoding='utf-8')
css=(root/'kwc-adapter-bluemap/src/main/resources/web/chat.css').read_text(encoding='utf-8')
check('kwcFaIcon("shield-halved")' in js[js.index('function kwcRoomRetentionBadge('):js.index('function wireKwcRetentionBadges(')], 'exempt badge uses shield icon')
check('kwc-retention-exemption" aria-hidden="true">−' not in js, 'old dash glyph removed')
check('kwcRoomRetentionBadge("dm", thread)' in js,'DM list displays retention badge')
check('kwcRoomRetentionBadge("dm", thread) : ""' in js or 'thread ? kwcRoomRetentionBadge("dm", thread)' in js, 'open DM title displays retention badge')
check('kwc-private-search-float-row:has(> .kwc-private-search-float.kwc-hidden)' in css, 'search row collapses when search hidden')
check('flex: 0 0 44px' in css and 'height: 44px' in css,'search occupies separate vertical layout space')
check('kwc-retention-exemption svg' in css,'shield has dedicated size')
print('KWC_540_CP4N_DM_LIST_UI_PASS assertions='+str(checks))
