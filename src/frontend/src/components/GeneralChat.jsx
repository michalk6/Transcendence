import { useEffect, useRef, useState } from 'react'
import Form from 'react-bootstrap/Form'
import Button from 'react-bootstrap/Button'
import Alert from 'react-bootstrap/Alert'
import { getSenderColor } from '../senderColor'
import { apiFetch, ensureFreshAccessToken } from '../api'

export default function GeneralChat() {
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  const socketRef = useRef(null)
  const inputRef = useRef(null)
  const messagesEndRef = useRef(null)
  const [reconnectKey, setReconnectKey] = useState(0)

  useEffect(() => {
    let socket = null
    let closedByUs = false
    let retryTimer = null

    ensureFreshAccessToken().then((sessionAlive) => {
      if (!sessionAlive || closedByUs) {
        return
      }
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(protocol + '//' + window.location.host + '/ws/chat/general/')
      socketRef.current = socket

      socket.onopen = () => {
        setError('')
      }

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'general_message_list') {
          setMessages(data.message_list)
        } else if (data.type === 'general_message') {
          setMessages((prev) => [...prev, data.message])
        } else if (data.type === 'error') {
          setError(data.detail)
        }
      }

      socket.onclose = (event) => {
        if (closedByUs || event.code === 1000) {
          return
        }
        if (event.code >= 4000) {
          return
        }
        setError('Connection lost, reconnecting…')
        retryTimer = setTimeout(async () => {
          try {
            await apiFetch('/api/users/me/')
          } catch {
          }
          if (!closedByUs) {
            setReconnectKey((key) => key + 1)
          }
        }, 2000)
      }
    })

    return () => {
      closedByUs = true
      clearTimeout(retryTimer)
      if (socket) {
        socket.close()
      }
    }
  }, [reconnectKey])

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView()
    }
  }, [messages])

  function handleSubmit(event) {
    event.preventDefault()
    const content = inputRef.current.value

    if (content.trim() === '') {
      return
    }

    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setError('Connection lost, reconnecting…')
      return
    }

    socketRef.current.send(JSON.stringify({ action: 'send_message', content }))
    inputRef.current.value = ''
  }

  let errorAlert = null
  if (error) {
    errorAlert = <Alert variant="danger" className="py-2">{error}</Alert>
  }

  return (
    <div className="d-flex flex-column" style={{ height: '400px' }}>
      <div
        className="flex-grow-1 overflow-auto mb-2 p-2 rounded"
        style={{ backgroundColor: '#000', border: '1px solid #333' }}
      >
        {messages.map((message, index) => (
          <div key={index} className="text-break">
            <span className="username-truncate" style={{ color: getSenderColor(message.sender.id) }}>{message.sender.username}</span>: {message.content}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {errorAlert}

      <Form onSubmit={handleSubmit} className="d-flex gap-2">
        <Form.Control name="message" ref={inputRef} placeholder="Message" autoComplete="off" maxLength={2000} />
        <Button type="submit">Send</Button>
      </Form>
    </div>
  )
}
