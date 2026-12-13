import { useEffect, useState } from 'react'
import Offcanvas from 'react-bootstrap/Offcanvas'
import Tab from 'react-bootstrap/Tab'
import Nav from 'react-bootstrap/Nav'
import ProfileTab from './ProfileTab'
import FriendsTab from './FriendsTab'
import GeneralChat from './GeneralChat'
import GroupRoomList from './GroupRoomList'
import PrivateChat from './PrivateChat'
import GroupChat from './GroupChat'
import { apiFetch, ensureFreshAccessToken } from '../api'

export default function SidePanel({ show, onHide, user, onLogout, onUserUpdated }) {
  const [reloadKey, setReloadKey] = useState(0)
  const [activeTab, setActiveTab] = useState('profile')
  const [chatPartner, setChatPartner] = useState(null)
  const [openGroupRoom, setOpenGroupRoom] = useState(null)
  const [chatSocket, setChatSocket] = useState(null)
  const [lastMessage, setLastMessage] = useState(null)
  const [lastError, setLastError] = useState(null)
  const [onlineUserIds, setOnlineUserIds] = useState(new Set())
  const [reconnectKey, setReconnectKey] = useState(0)
  const bump = () => setReloadKey(reloadKey + 1)
  const [viewKey, setViewKey] = useState(0)

  useEffect(() => {
    if (show) {
      setViewKey((key) => key + 1)
    }
  }, [show])

  useEffect(() => {
    if (!user) {
      return
    }

    let socket = null
    let closedByUs = false
    let retryTimer = null

    ensureFreshAccessToken().then((sessionAlive) => {
      if (!sessionAlive || closedByUs) {
        return
      }
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(protocol + '//' + window.location.host + '/ws/chat/')

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'message_created') {
          setLastMessage(data.message)
        } else if (data.type === 'error') {
          setLastError(data.detail)
        } else if (data.type === 'online_users') {
          setOnlineUserIds(new Set(data.online_users.map((onlineUser) => onlineUser.id)))
        } else if (data.type === 'user_status') {
          setOnlineUserIds((prev) => {
            const next = new Set(prev)
            if (data.status === 'online') {
              next.add(data.user_id)
            } else {
              next.delete(data.user_id)
            }
            return next
          })
        }
      }

      socket.onopen = () => {
        setChatSocket(socket)
        socket.send(JSON.stringify({ action: 'get_online_users' }))
      }

      socket.onclose = (event) => {
        setChatSocket(null)
        if (closedByUs || event.code === 1000) {
          return
        }
        if (event.code >= 4000) {
          return
        }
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
      setChatSocket(null)
    }
  }, [user, reconnectKey])

  function handleMessage(friend) {
    setChatPartner(friend)
  }

  function handleOpenGroup(room) {
    setOpenGroupRoom({ id: room.id, name: room.name })
    setActiveTab('group')
  }

  let friendsContent = null
  if (chatPartner) {
    friendsContent = (
      <PrivateChat
        otherUserId={chatPartner.id}
        otherUsername={chatPartner.username}
        onBack={() => setChatPartner(null)}
        socket={chatSocket}
        lastMessage={lastMessage}
        lastError={lastError}
      />
    )
  } else if (user) {
    friendsContent = (
      <FriendsTab
        key={viewKey}
        username={user.username}
        onChanged={bump}
        onMessage={handleMessage}
        reloadKey={reloadKey}
        onlineUserIds={onlineUserIds}
      />
    )
  }

  let groupContent = null
  if (openGroupRoom) {
    groupContent = (
      <GroupChat
        roomId={openGroupRoom.id}
        roomName={openGroupRoom.name}
        onBack={() => setOpenGroupRoom(null)}
        socket={chatSocket}
        lastMessage={lastMessage}
        lastError={lastError}
        username={user.username}
      />
    )
  } else if (user) {
    groupContent = (
      <GroupRoomList key={viewKey} username={user.username} onOpenRoom={handleOpenGroup} />
    )
  }

  return (
    <Offcanvas show={show} onHide={onHide} placement="end" className="bg-body-tertiary">
      <Offcanvas.Header closeButton closeVariant="white">
        <Offcanvas.Title>
          {user ? <span className="username-truncate">{user.username}</span> : 'Menu'}
        </Offcanvas.Title>
      </Offcanvas.Header>

      <Offcanvas.Body>
        {!user ? (
          <p className="text-body-secondary">Sign in to see the panel.</p>
        ) : (
          <Tab.Container
            activeKey={activeTab}
            onSelect={(key) => {
              setActiveTab(key)
              setViewKey((viewKey) => viewKey + 1)
            }}
          >
            <Nav
              variant="tabs"
              className="mb-3"
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}
            >
              <Nav.Item>
                <Nav.Link eventKey="profile" className="text-center">Profile</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="friends" className="text-center">Friends</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="chat" className="text-center">General Chat</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="group" className="text-center">Group Chats</Nav.Link>
              </Nav.Item>
            </Nav>

            <Tab.Content>
              <Tab.Pane eventKey="profile">
                <ProfileTab user={user} onLogout={onLogout} onUserUpdated={onUserUpdated} />
              </Tab.Pane>

              <Tab.Pane eventKey="friends">
                {friendsContent}
              </Tab.Pane>

              <Tab.Pane eventKey="chat">
                <GeneralChat />
              </Tab.Pane>

              <Tab.Pane eventKey="group">
                {groupContent}
              </Tab.Pane>
            </Tab.Content>
          </Tab.Container>
        )}
      </Offcanvas.Body>
    </Offcanvas>
  )
}
