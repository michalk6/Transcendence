import { useEffect, useRef, useState } from 'react'
import Form from 'react-bootstrap/Form'
import Button from 'react-bootstrap/Button'
import Alert from 'react-bootstrap/Alert'
import { apiFetch } from '../api'

export default function PrivateChat({ otherUserId, otherUsername, onBack, socket, lastMessage, lastError }) {
  const [roomId, setRoomId] = useState(null)
  const [messages, setMessages] = useState([])
  const [pendingNewRoom, setPendingNewRoom] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  async function fetchMessages(id) {
    const response = await apiFetch('/api/chat/chat-rooms/' + id + '/messages/')
    if (!response.ok) {
      setError('Could not load messages.')
      return
    }
    const data = await response.json()
    setMessages(data.results.slice().reverse())
  }

  async function fetchRoom() {
    const params = new URLSearchParams({
      room_type: 'PRIVATE',
      page_size: 100,
    })
    const response = await apiFetch('/api/chat/chat-rooms/?' + params)
    if (!response.ok) {
      setError('Could not load conversation.')
      return
    }
    const data = await response.json()
    const room = data.results.find((chatRoom) => chatRoom.members.includes(otherUserId))
    if (!room) {
      setRoomId(null)
      setMessages([])
      return
    }
    setRoomId(room.id)
    await fetchMessages(room.id)
  }

  useEffect(() => {
    fetchRoom()
  }, [otherUserId])

  useEffect(() => {
    if (socket) {
      fetchRoom()
    }
  }, [socket])

  useEffect(() => {
    if (!lastMessage) {
      return
    }

    if (roomId) {
      if (lastMessage.chat_room === roomId) {
        setMessages((prev) => [...prev, lastMessage])
      }
      return
    }

    if (lastMessage.sender === otherUserId || pendingNewRoom) {
      setRoomId(lastMessage.chat_room)
      setMessages((prev) => [...prev, lastMessage])
      setPendingNewRoom(false)
    }
  }, [lastMessage])

  useEffect(() => {
    if (lastError) {
      setError(lastError)
    }
  }, [lastError])

  function handleSend(event) {
    event.preventDefault()
    setError('')

    if (!socket) {
      setError('Not connected yet, try again in a moment.')
      return
    }

    const content = inputRef.current.value

    if (content.trim() === '') {
      return
    }

    let message = { content }
    if (roomId) {
      message.chat_room = roomId
    } else {
      message.receiver = otherUserId
      setPendingNewRoom(true)
    }

    socket.send(JSON.stringify({ action: 'send_message', message }))
    inputRef.current.value = ''
  }

  let errorAlert = null
  if (error) {
    errorAlert = <Alert variant="danger" className="py-2">{error}</Alert>
  }

  return (
    <div className="d-flex flex-column" style={{ height: '400px' }}>
      <Button variant="outline-secondary" size="sm" className="mb-2 align-self-start" onClick={onBack}>
        Back
      </Button>

      <div className="mb-1 text-body-secondary text-truncate">{otherUsername}</div>

      {errorAlert}

      <div
        className="flex-grow-1 overflow-auto mb-2 p-2 rounded"
        style={{ backgroundColor: '#000', border: '1px solid #333' }}
      >
        {messages.map((message) => {
          let senderLabel = 'Me'
          if (message.sender === otherUserId) {
            senderLabel = otherUsername
          }
          return (
            <div key={message.id} className="text-break">
              <span className="accent-neon username-truncate">{senderLabel}</span>: {message.content}
            </div>
          )
        })}
      </div>

      <Form onSubmit={handleSend} className="d-flex gap-2">
        <Form.Control name="message" ref={inputRef} placeholder="Message" autoComplete="off" maxLength={2000} />
        <Button type="submit">Send</Button>
      </Form>
    </div>
  )
}
