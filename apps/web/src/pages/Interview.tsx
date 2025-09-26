import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useConnectionState,
  useRoomContext,
  useDataChannel
} from '@livekit/components-react'
import '@livekit/components-styles'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { RoomEvent } from 'livekit-client'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000'

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
  id?: string
}

export function Interview() {
  const [identity, setIdentity] = useState('user-' + Math.floor(Math.random() * 9999))
  const [roomName, setRoomName] = useState('dev')
  const [token, setToken] = useState<string | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [compose, setCompose] = useState('')
  const [playbackMuted, setPlaybackMuted] = useState(false)
  const [assistantState, setAssistantState] = useState<'restarting' | 'ready' | 'recovering' | 'unknown'>('unknown')

  const joined = useMemo(() => Boolean(token && url), [token, url])

  const handleJoin = useCallback(async () => {
    const u = new URL(`${API_BASE_URL}/livekit/token`)
    u.searchParams.set('identity', identity)
    u.searchParams.set('room', roomName)
    const res = await fetch(u.toString())
    if (!res.ok) throw new Error('Failed to get token')
    const json = await res.json()
    setToken(json.token)
    setUrl(json.url)
  }, [identity, roomName])

  const handleLeave = useCallback(() => {
    setToken(null)
    setUrl(null)
  }, [])

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Interview session</CardTitle>
        </CardHeader>
        <CardContent>
          {!joined ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="text-sm text-muted-foreground">Your name</label>
                <Input value={identity} onChange={(e) => setIdentity(e.target.value)} placeholder="e.g. neel" />
              </div>
              <div className="sm:col-span-1">
                <label className="text-sm text-muted-foreground">Room</label>
                <Input value={roomName} onChange={(e) => setRoomName(e.target.value)} placeholder="e.g. dev" />
              </div>
              <div className="sm:col-span-1 flex items-end">
                <Button onClick={handleJoin} className="w-full">Join</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {url && token && (
                <LiveKitRoom
                  token={token}
                  serverUrl={url}
                  connectOptions={{ autoSubscribe: true }}
                  video={false}
                  audio={false}
                  onDisconnected={handleLeave}
                >
                  <RoomAudioRenderer muted={playbackMuted} />
                  <ConnectionStatus assistantState={assistantState} />
                  <LiveKitConversation 
                    onNewMessage={(message) => {
                      console.log('🎯 Adding message via LiveKit:', message)
                      setMessages(prev => {
                        // LiveKit's built-in deduplication - check if message already exists
                        const isDuplicate = prev.some(msg => 
                          msg.role === message.role && 
                          msg.content === message.content &&
                          msg.id === message.id
                        )
                        if (isDuplicate) {
                          console.log('⏭️ Skipping duplicate message:', message.content.substring(0, 50))
                          return prev
                        }
                        const enrichedContent = message.content.trim()
                        const lastMessage = prev[prev.length - 1]

                        if (lastMessage && lastMessage.role === message.role) {
                          if (enrichedContent.startsWith(lastMessage.content)) {
                            console.log('📈 Replacing with extended message', enrichedContent.substring(0, 50))
                            return [
                              ...prev.slice(0, -1),
                              { role: lastMessage.role, content: enrichedContent }
                            ]
                          }

                          if (lastMessage.content.startsWith(enrichedContent)) {
                            console.log('⏳ Ignoring shorter duplicate fragment')
                            return prev
                          }

                          const mergedContent = `${lastMessage.content}\n${enrichedContent}`.trim()
                          console.log('🔗 Merging message into previous turn:', mergedContent.substring(0, 50))
                          return [
                            ...prev.slice(0, -1),
                            { role: lastMessage.role, content: mergedContent }
                          ]
                        }

                        console.log('✅ Adding new unique message:', enrichedContent.substring(0, 50))
                        return [...prev, { role: message.role, content: enrichedContent, id: message.id }]
                      })
                    }}
                    onStateChange={setAssistantState}
                    onRestart={() => setMessages([])}
                  />
                  <div className="flex flex-wrap items-center gap-2 py-2">
                    <Button variant="destructive" onClick={handleLeave}>Leave</Button>
                    <InRoomControls
                    onLeave={handleLeave}
                    playbackMuted={playbackMuted}
                    onTogglePlaybackMuted={() => setPlaybackMuted((m) => !m)}
                    />
                  </div>
                </LiveKitRoom>
              )}
              <ChatPanel messages={messages} />
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
                <Textarea
                  placeholder="Type to simulate transcript..."
                  value={compose}
                  onChange={(e) => setCompose(e.target.value)}
                />
                  <Button 
                    onClick={async () => {
                      if (!compose.trim()) return
                      const userText = compose.trim()
                      
                      // Add user message to chat only (no test system)
                      setMessages((m) => [...m, { role: 'user', content: userText }])
                      setCompose('')
                      
                      // Note: Real voice conversations will be handled by the AWS NovaSonic agent
                      // This text simulation is for testing UI only - no backend call needed
                      console.log('📝 Text simulation message:', userText, '(Real conversations use voice + AWS NovaSonic)')
                    }}
                  >Send</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ConnectionStatus({ assistantState }: { assistantState: 'restarting' | 'ready' | 'recovering' | 'unknown' }) {
  const state = useConnectionState()
  const isConnected = state === 'connected'
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={isConnected ? 'text-green-600' : 'text-muted-foreground'}>
        Connection: {state}
      </span>
      <span className="text-muted-foreground">•</span>
      <span className={assistantState === 'ready' ? 'text-green-600' : 'text-muted-foreground'}>
        Assistant: {assistantState}
      </span>
    </div>
  )
}

// Official LiveKit conversation component using built-in patterns
function LiveKitConversation({
  onNewMessage,
  onStateChange,
  onRestart
}: {
  onNewMessage: (message: ChatMessage) => void
  onStateChange: (state: 'restarting' | 'ready' | 'recovering' | 'unknown') => void
  onRestart: () => void
}) {
  const connectionState = useConnectionState()
  const room = useRoomContext()
  const seenFragmentsRef = useRef<Map<string, string>>(new Map())
  const lastControlStateRef = useRef<string>('unknown')

  const processPayload = useCallback(
    (payload: string, source: 'dataChannel' | 'roomEvent') => {
      try {
        const parsed = JSON.parse(payload) as {
          type?: string
          text?: string
          final?: boolean
          replace?: boolean
          id?: string
          timestamp?: number
        }

        if (!parsed?.type || !parsed?.text) {
          console.log('⚠️ Ignoring non-conversation payload', { parsed, source })
          return
        }

        const key = parsed.id || `${parsed.type}`
        const existing = seenFragmentsRef.current.get(key) || ''

        if (parsed.replace) {
          console.log('♻️ Replacement message received', { key, source })
          seenFragmentsRef.current.delete(key)
          const role = parsed.type === 'assistant' ? 'assistant' : 'user'
          onNewMessage({ role, content: parsed.text, id: parsed.id })
          return
        }

        const next = `${existing}${parsed.text}`

        if (parsed.final) {
          seenFragmentsRef.current.delete(key)
          const role = parsed.type === 'assistant' ? 'assistant' : 'user'
          console.log('🧾 Emitting final message', { key, role, text: next })
          onNewMessage({ role, content: next, id: parsed.id })
          return
        }

        seenFragmentsRef.current.set(key, next)
        console.log('🧩 Stored partial fragment', { key, length: next.length })
      } catch (error) {
        console.log('❌ LiveKit message parse error:', error, { payload, source })
      }
    },
    [onNewMessage]
  )

  useDataChannel({
    topic: 'lk.transcription',
    onMessage: useCallback(
      (data, participant, topic) => {
        console.log('📱 LiveKit useDataChannel received:', {
          participantId: participant?.identity,
          topic,
          connected: connectionState
        })

        const text = typeof data === 'string' ? data : new TextDecoder().decode(data as ArrayBuffer)
        processPayload(text, 'dataChannel')
      },
      [connectionState, processPayload]
    )
  })

  useDataChannel({
    topic: 'lk.control',
    onMessage: useCallback(
      (data) => {
        const text = typeof data === 'string' ? data : new TextDecoder().decode(data as ArrayBuffer)
        try {
          const parsed = JSON.parse(text) as { type?: string; text?: string }
          if (parsed?.type === 'session_state' && parsed.text) {
            const stateText = parsed.text.toLowerCase()
            let state: 'restarting' | 'ready' | 'recovering' | 'unknown' = 'unknown'
            if (stateText.includes('ready')) state = 'ready'
            else if (stateText.includes('recovering')) state = 'recovering'
            else if (stateText.includes('restart')) state = 'restarting'

            if (lastControlStateRef.current !== state) {
              lastControlStateRef.current = state
              onStateChange(state)
              if (state === 'restarting') {
                onRestart()
              }
            }
          }
        } catch (error) {
          console.log('⚠️ Invalid control payload', error)
        }
      },
      [onStateChange]
    )
  })

  useEffect(() => {
    if (!room) return

    const handleData = (payload: Uint8Array, participant, kind, topic) => {
      console.log('🛰️ RoomEvent.DataReceived', {
        topic,
        participantId: participant?.identity,
        connected: connectionState
      })

      try {
        const text = new TextDecoder().decode(payload)
        if (topic === 'lk.control') {
          lastControlStateRef.current = 'unknown'
          try {
            const parsed = JSON.parse(text) as { type?: string; text?: string }
            if (parsed?.type === 'session_state' && parsed.text) {
              const stateText = parsed.text.toLowerCase()
              let state: 'restarting' | 'ready' | 'recovering' | 'unknown' = 'unknown'
              if (stateText.includes('ready')) state = 'ready'
              else if (stateText.includes('recovering')) state = 'recovering'
              else if (stateText.includes('restart')) state = 'restarting'
              lastControlStateRef.current = state
              onStateChange(state)
              if (state === 'restarting') {
                onRestart()
              }
            }
          } catch (error) {
            console.log('⚠️ Invalid control payload (room event)', error)
          }
          return
        }

        processPayload(text, 'roomEvent')
      } catch (error) {
        console.log('❌ RoomEvent payload decode error:', error)
      }
    }

    room.on(RoomEvent.DataReceived, handleData)

    return () => {
      room.off(RoomEvent.DataReceived, handleData)
    }
  }, [room, connectionState, processPayload, onStateChange])

  return null
}

function InRoomControls({ onLeave, playbackMuted, onTogglePlaybackMuted }: { onLeave: () => void; playbackMuted: boolean; onTogglePlaybackMuted: () => void }) {
  const room = useRoomContext()
  const [micEnabled, setMicEnabled] = useState(false)

  const start = useCallback(async () => {
    await room.localParticipant.setMicrophoneEnabled(true)
    setMicEnabled(true)
  }, [room])

  const pause = useCallback(async () => {
    await room.localParticipant.setMicrophoneEnabled(false)
    setMicEnabled(false)
  }, [room])

  const resume = start

  const stop = useCallback(async () => {
    await room.localParticipant.setMicrophoneEnabled(false)
    setMicEnabled(false)
  }, [room])

  const muteUnmute = useCallback(async () => {
    if (micEnabled) {
      await room.localParticipant.setMicrophoneEnabled(false)
      setMicEnabled(false)
    } else {
      await room.localParticipant.setMicrophoneEnabled(true)
      setMicEnabled(true)
    }
  }, [room, micEnabled])

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={micEnabled ? stop : start}>{micEnabled ? 'Stop' : 'Start'}</Button>
      <Button variant="secondary" onClick={micEnabled ? pause : resume} disabled={!micEnabled}>{micEnabled ? 'Pause' : 'Resume'}</Button>
      <Button variant="outline" onClick={muteUnmute}>{micEnabled ? 'Mute' : 'Unmute'}</Button>
      <Button variant="outline" onClick={onTogglePlaybackMuted}>{playbackMuted ? 'Unmute Output' : 'Mute Output'}</Button>
    </div>
  )
}

function ChatPanel({ messages }: { messages: ChatMessage[] }) {
  return (
    <div className="mt-2 rounded-lg border bg-card p-4">
      <div className="text-sm font-medium mb-3">Conversation</div>
      <div className="space-y-2 max-h-64 overflow-auto pr-1">
        {messages.length === 0 ? (
          <div className="text-sm text-muted-foreground">No messages yet. Speak to start.</div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                {m.content}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}


