/**
 * One-shot loopback sender for tray flash manual test. Not part of CI.
 *
 * Usage:
 *   npx esbuild scripts/send-tray-test-once.ts --bundle --platform=node --target=node22 --outfile=out/send-tray-test-once.cjs --log-level=warning
 *   node out/send-tray-test-once.cjs
 */
import { randomUUID } from 'node:crypto'
import { MSG_TYPES, type MsgPayload, type Profile } from '../src/shared/protocol'
import { makeEnvelope } from '../src/main/net/codec'
import { UdpChannel } from '../src/main/net/udp'
import { PeerRegistry } from '../src/main/net/peer-registry'
import { Messenger, type DedupStore, type QueueStore } from '../src/main/net/messenger'

const TARGET_NODE = 'fec59526-6b4a-4147-9988-1aa36ce7ea3c'
const TARGET_HOST = '127.0.0.1'
const TARGET_UDP = 17878
const TARGET_TCP = 17879
const TEXT =
  '【托盘测试】这是一条测试消息。请把主窗口最小化或关到托盘，看托盘图标是否在闪。'

class MemQueue implements QueueStore {
  items: Array<{ msgId: string; peerId: string; envelopeJson: string; created: number }> = []
  enqueue(msgId: string, peerId: string, envelopeJson: string, created: number): void {
    this.remove(msgId, peerId)
    this.items.push({ msgId, peerId, envelopeJson, created })
  }
  listByPeer(peerId: string): Array<{ msgId: string; envelopeJson: string }> {
    return this.items
      .filter((i) => i.peerId === peerId)
      .sort((a, b) => a.created - b.created)
      .map((i) => ({ msgId: i.msgId, envelopeJson: i.envelopeJson }))
  }
  remove(msgId: string, peerId: string): void {
    this.items = this.items.filter((i) => !(i.msgId === msgId && i.peerId === peerId))
  }
  removeMessage(msgId: string): void {
    this.items = this.items.filter((i) => i.msgId !== msgId)
  }
  prune(ttlMs: number, maxPerPeer: number): Array<{ msgId: string; peerId: string }> {
    const cutoff = Date.now() - ttlMs
    const pruned = this.items
      .filter((i) => i.created < cutoff)
      .map((i) => ({ msgId: i.msgId, peerId: i.peerId }))
    this.items = this.items.filter((i) => i.created >= cutoff)
    void maxPerPeer
    return pruned
  }
}

class MemDedup implements DedupStore {
  private readonly seen = new Map<string, number>()
  commitText(msgId: string, recvTs: number, persist: () => void): void {
    if (this.has(msgId)) return
    persist()
    this.add(msgId, recvTs)
  }
  has(msgId: string): boolean {
    return this.seen.has(msgId)
  }
  add(msgId: string, recvTs: number): void {
    this.seen.set(msgId, recvTs)
  }
  prune(ttlMs: number): void {
    const cutoff = Date.now() - ttlMs
    for (const [id, ts] of this.seen) if (ts < cutoff) this.seen.delete(id)
  }
}

const targetProfile: Profile = {
  nodeId: TARGET_NODE,
  nick: 'oeyoews',
  company: '',
  dept: '',
  team: 'abc',
  avatar: 200,
  profileRev: 57,
  host: 'localhost',
  platform: 'win32',
  tcpPort: TARGET_TCP,
  ver: '2.0.1',
  caps: []
}

const senderId = `tray-test-${randomUUID()}`
const udp = new UdpChannel({ port: 0, bindAddress: '127.0.0.1', broadcastTargets: [] })
const registry = new PeerRegistry(senderId)
const messenger = new Messenger({
  udp,
  registry,
  selfId: senderId,
  queue: new MemQueue(),
  dedup: new MemDedup(),
  timings: { ackRetrySchedule: [80, 160, 320, 640, 1000] }
})

async function main(): Promise<void> {
  await udp.start()
  registry.touch(TARGET_NODE, TARGET_HOST, TARGET_UDP, targetProfile)

  const env = makeEnvelope<MsgPayload>(MSG_TYPES.msg, senderId, { kind: 'text', text: TEXT })
  const outcome = await messenger.sendUserMessage(TARGET_NODE, env)
  await udp.stop()

  console.log(JSON.stringify({ outcome, msgId: env.id, to: TARGET_NODE, text: TEXT }))
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})