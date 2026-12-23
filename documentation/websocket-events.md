# VYBEME — WebSocket Event Contract

Connected via Socket.IO on `NEXT_PUBLIC_WS_URL` (default `http://localhost:4000`) with JWT handshake auth (`auth: { token }`).

| Event | Direction | Payload |
| --- | --- | --- |
| `room:join` | Client → Server | `{ room: "stream:<id>" \| "party:<id>" }` |
| `room:leave` | Client → Server | `{ room: string }` |
| `presence:update` | Server → All | `{ userId, isOnline, lastActiveAt }` |
| `match:found` | Server → User | `{ matchId, candidate }` |
| `call:incoming` | Server → User | `VideoCallSession` |
| `call:state` | Server → Both | `{ callId, status, billedMinutes, totalCoinsCharged }` |
| `call:signal` | Bidirectional | `{ callId, fromUserId/targetUserId, signalType, payload }` |
| `chat:message` | Server → Both | `ChatMessage` |
| `chat:typing` | Bidirectional | `{ conversationId, userId/peerId, isTyping }` |
| `chat:read` | Server → Peer | `{ conversationId, userId }` |
| `live:comment` | Server → Room | `{ streamId, id, userId, userName, text, createdAt }` |
| `live:like` | Server → Room | `{ streamId, likesCount }` |
| `live:pk_update` | Server → Rooms | `PkBattle` |
| `gift:received` | Server → Room/User | `{ contextType, contextId, senderName, recipientId, gift }` |
| `party:update` | Server → Room | `PartyRoom` |
| `party:chat` | Server → Room | `{ roomId, id, userName, text, createdAt }` |
| `notification:new` | Server → User | `{ id, title, body, category, createdAt }` |
