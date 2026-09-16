# Relay & Multi-Server

[Documentation home](README.md)

## How to use

- Relay connects KWC servers and carries selected chat/event data.
- Where supported, scope can be Relay-wide or local.
- Remote users retain origin-server identity so same-name users are not merged.

### More detail

### Multi-Server Relay

KOKOTO WebChat 5.3.2 uses **Relay Protocol 2.2** over the Relay v2 trust/encryption model. Public chat, cross-server 1:1 DM/read/delete/reaction/typing, targeted event lookup/join, and remote public-profile lookup use capability-negotiated 2.x traffic; group-chat rooms remain local. Each peer can independently allow sending and receiving `public-chat`, `event`, `dm`, and `profile` traffic.

Relay v2 is configured as `groups -> peers`. Each group has one shared secret, and its peer entries contain only server ID, API URL and enabled state. For first setup, use `shared-secret: ""` on one server, start/reload KWC, then copy the generated value from that server's `config.yml` to the other servers in the same group. Existing non-empty secrets are never regenerated; a non-empty manual secret shorter than 32 characters remains invalid. Both servers must list each other in the same group, and the same peer ID cannot be registered in multiple local groups.

```yaml
server-relay:
  enabled: true
  server-id: "server1"
  groups:
    - id: "main"
      shared-secret: ""
      forwarding:
        enabled: false
      peers:
        - id: "server2"
          url: "https://server2.example.com/chat/api"
          enabled: true
```

Direct relay uses 5.0.0-style request-by-request operation: `/relay/v2/message` independently authenticates and carries AES-256-GCM encrypted payloads using directional keys derived with HKDF-SHA256. `/relay/v2/handshake` is a stateless diagnostic identity/health probe only and never controls direct routing. Direct HTTP is allowed with a warning. Forwarding is same-group and peer-specific: an http:// peer is excluded only from forwarding through that peer, while other https:// peers remain eligible.

Relay v2 is hop-by-hop authenticated encryption, not E2EE. A forwarding server is a trusted participant that decrypts and re-encrypts the payload for the next hop. If a group secret is exposed, rotate that secret on every member of the group.

The first 5.0.0 → 5.1.0 migration disables relay instead of guessing groups from the old flat topology. Define v2 groups explicitly, then set `server-relay.enabled: true` and run `/kchat reload`.

See `docs/en/13-relay-multi-server.md` for the full protocol and operational reference.

## Settings / operation

The most relevant top-level configuration areas are:

- `server-relay`
- `discordsrv`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- The Relay capability `game` advertises Event support; targeted Event lookup/action forwarding uses `game-request` messages.
- Relay Protocol 2.2 carries canonical events/messages and delete capability.
- Ownership/management authority stays at the origin; remote personal blocking uses origin server + UUID.

Relay peers exchange signed, capability-scoped envelopes. Source/send/receive policies gate data classes independently. Stable origin identity and message IDs prevent remote names or local numeric IDs from becoming authorization boundaries.

## Troubleshooting

- Missing remote traffic: check server IDs, peer URL/TLS, source filters and logs on both ends.
- Do not duplicate server IDs.

---

← [Standalone, Adapters & PiP](12-standalone-adapters.md) · [Documentation home](README.md) · [HTTPS & Web Hosting](14-https-hosting.md) →
