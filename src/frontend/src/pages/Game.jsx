import { useState } from 'react'
import Container from 'react-bootstrap/Container'
import Card from 'react-bootstrap/Card'
import Button from 'react-bootstrap/Button'
import Nav from 'react-bootstrap/Nav'

import Header from '../components/Header'
import Footer from '../components/Footer'
import SidePanel from '../components/SidePanel'
import GameLobby from '../components/GameLobby'
import GameBoard from '../components/GameBoard'
import LiveMatches from '../components/LiveMatches'

export default function Game({ onNavigate, user, onLogout, onUserUpdated }) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [activeTab, setActiveTab] = useState('lobby')

  function openAsPlayer(id, mySymbol) {
    setSelectedMatch({ id, mySymbol, spectator: false })
  }

  function openAsSpectator(id) {
    setSelectedMatch({ id, mySymbol: null, spectator: true })
  }

  let gameContent = null
  if (selectedMatch) {
    gameContent = (
      <Card bg="body-tertiary">
        <Card.Body>
          <GameBoard
            key={selectedMatch.id + (selectedMatch.spectator ? '-watch' : '-play')}
            matchId={selectedMatch.id}
            mySymbol={selectedMatch.mySymbol}
            spectator={selectedMatch.spectator}
            userId={user.id}
            onBack={() => setSelectedMatch(null)}
          />
        </Card.Body>
      </Card>
    )
  } else {
    let tabContent = (
      <GameLobby userId={user.id} onSelectMatch={openAsPlayer} />
    )
    if (activeTab === 'live') {
      tabContent = (
        <LiveMatches userId={user.id} onWatch={openAsSpectator} onResume={openAsPlayer} />
      )
    }

    gameContent = (
      <Card bg="body-tertiary" style={{ minWidth: 'min(400px, 100%)' }}>
        <Card.Header>
          <Nav variant="tabs" activeKey={activeTab} onSelect={(key) => setActiveTab(key)}>
            <Nav.Item>
              <Nav.Link eventKey="lobby">Lobby</Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="live">Live matches</Nav.Link>
            </Nav.Item>
          </Nav>
        </Card.Header>
        <Card.Body>
          {tabContent}
        </Card.Body>
      </Card>
    )
  }

  return (
    <>
      <Header onNavigate={onNavigate} user={user} onOpenPanel={() => setPanelOpen(true)} />

      <SidePanel
        show={panelOpen}
        onHide={() => setPanelOpen(false)}
        user={user}
        onLogout={onLogout}
        onUserUpdated={onUserUpdated}
      />

      <Container className="py-4 d-flex flex-column align-items-center">
        <Button
          variant="outline-secondary" className="align-self-start mb-3"
          onClick={() => onNavigate?.('home')}
        >
          ← Back
        </Button>

        {gameContent}
      </Container>

      <Footer />
    </>
  )
}
