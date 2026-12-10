import { useEffect, useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Container from 'react-bootstrap/Container'
import Row from 'react-bootstrap/Row'
import Col from 'react-bootstrap/Col'
import Card from 'react-bootstrap/Card'
import Button from 'react-bootstrap/Button'

import Header from '../components/Header'
import Footer from '../components/Footer'
import SidePanel from '../components/SidePanel'
import UserProfile from '../components/UserProfile'
import GameRules from '../components/GameRules'
import { fetchTopPlayers } from '../ranking'

export default function Home({ onNavigate, user, onLogout, onUserUpdated, notice, onCloseNotice }) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [topPlayers, setTopPlayers] = useState(null)
  const [profileUsername, setProfileUsername] = useState(null)
  const [showRules, setShowRules] = useState(false)

  useEffect(() => {
    fetchTopPlayers(3).then(setTopPlayers)
  }, [])

  useEffect(() => {
    if (!user) {
      setPanelOpen(false)
    }
  }, [user])

  return (
    <>
      <Header onNavigate={onNavigate} user={user} onOpenPanel={() => setPanelOpen(true)}/>

      <SidePanel
        show={panelOpen}
        onHide={() => setPanelOpen(false)}
        user={user}
        onLogout={onLogout}
        onUserUpdated={onUserUpdated}
      />

      <Container fluid className="py-4">
        {notice && (
          <Alert variant="success" className="text-center" dismissible onClose={onCloseNotice}>
            {notice}
          </Alert>
        )}
        <Row className="g-4">
          <Col lg={3}>
            <Card bg="body-tertiary" className="h-100">
              <Card.Body>
                <Card.Title>Player Profile</Card.Title>
                {user ? (
                  <Card.Text className="mt-2">
                    Signed in as <span className="accent-neon">{user.username}</span>
                  </Card.Text>
                ) : (
                  <Card.Text className="text-body-secondary mt-2">
                    Sign in to save your stats and climb the ranks.
                  </Card.Text>
                )}
              </Card.Body>
            </Card>
          </Col>

          <Col lg={6}>
            <Card bg="body-tertiary" className="h-100">
              <Card.Body className="d-flex flex-column align-items-center justify-content-center text-center">
                {user ? (
                  <Button
                    className="btn-register px-5 py-3 fs-4"
                    onClick={() => onNavigate?.('game')}
                  >
                    Play
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    className="px-5 py-3 fs-4"
                    onClick={() => onNavigate?.('login')}
                  >
                    Sign in to play
                  </Button>
                )}
                <Button
                  variant="outline-secondary"
                  className="mt-3"
                  onClick={() => setShowRules(true)}
                >
                  How to play
                </Button>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={3}>
            <Card bg="body-tertiary" className="h-100">
              <Card.Body>
                <Card.Title>Top 3 Ranking</Card.Title>
                {topPlayers && topPlayers.length === 0 && (
                  <Card.Text className="text-body-secondary mt-2">
                    No wins yet. Be the first!
                  </Card.Text>
                )}
                {topPlayers && topPlayers.length > 0 && (
                  <ol className="mt-2 ps-3 mb-0">
                    {topPlayers.map((player) => (
                      <li key={player.id} className="mb-1">
                        <div className="d-flex justify-content-between gap-2">
                          <Button
                            variant="link"
                            className="p-0 border-0 text-decoration-none text-truncate"
                            style={{ maxWidth: '20ch' }}
                            onClick={() => setProfileUsername(player.username)}
                          >
                            {player.username}
                          </Button>
                          <span className="accent-neon text-nowrap">{player.wins} {player.wins === 1 ? 'win' : 'wins'}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      <UserProfile
        username={profileUsername}
        onClose={() => setProfileUsername(null)}
      />

      <GameRules show={showRules} onClose={() => setShowRules(false)} />

      <Footer />
    </>
  )
}
