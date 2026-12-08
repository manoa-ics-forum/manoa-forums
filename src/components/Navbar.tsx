'use client';

import { signOut, useSession } from 'next-auth/react'; // v5 compatible
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { BoxArrowRight, Lock, Person } from 'react-bootstrap-icons';

const NavBar: React.FC = () => {
  const { data: session, status } = useSession();
  const pathName = usePathname();
  if (status === 'loading') return null;
  const accountName = session?.user?.name || session?.user?.email;
  const handleSignOut = async () => {
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    try {
      await signOut({ redirect: false });
    } catch (error) {
      console.error('Failed to sign out:', error);
      window.alert('Unable to sign out. Please try again.');
      return;
    }

    window.location.assign(currentUrl);
  };
  const navButtonGroupStyle: React.CSSProperties = {
    backgroundColor: '#01723E',
    borderRadius: '9999px',
    padding: '0.35rem 0.5rem',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  };
  const navButtonStyle: React.CSSProperties = {
    backgroundColor: '#FFFFFF',
    color: '#01723E',
    borderRadius: '9999px',
    fontWeight: 800,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    padding: '0.7rem 2rem',
    lineHeight: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '180px',
    boxShadow: 'none',
  };
  return (
    <Navbar
      variant="dark"
      expand="lg"
      style={{ backgroundColor: '#01723E', minHeight: '78px', padding: '0.5rem 0' }}
    >
      <Container fluid style={{ padding: '0 8%' }}>
        <Navbar.Brand href="/">
          <Image
            src="/forumsLogo.png"
            alt="University of Hawaii at Manoa Forums"
            width={140}
            height={50}
            unoptimized
          />
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto">
            {session ? (
              <div style={navButtonGroupStyle}>
                <Nav.Link
                  id="create-post-nav"
                  href="/create-post"
                  active={pathName === '/create-post'}
                  style={navButtonStyle}
                >
                  Create Post
                </Nav.Link>
                <Nav.Link
                  href="/forums"
                  active={pathName === '/forums'}
                  style={navButtonStyle}
                >
                  View Forums
                </Nav.Link>
                <NavDropdown
                  id="login-dropdown"
                  className="user-account-nav"
                  title={
                    <span className="d-inline-flex align-items-center gap-1">
                      <Image
                        alt=""
                        className="rounded-circle"
                        height={24}
                        src={session.user.image ?? '/defaultProfiles/1.png'}
                        style={{ objectFit: 'cover', border: '1px solid white' }}
                        unoptimized={(session.user.image ?? '').startsWith('data:')}
                        width={24}
                      />
                      {accountName}
                    </span>
                  }
                >
                  <NavDropdown.Item
                    id="login-dropdown-view-profile"
                    href={session.user.name
                      ? `/profile/${encodeURIComponent(session.user.name)}`
                      : '/profile'}
                  >
                    <Person />
                    View Profile
                  </NavDropdown.Item>
                  <NavDropdown.Item
                    id="login-dropdown-sign-out"
                    as="button"
                    type="button"
                    onClick={() => {
                      void handleSignOut();
                    }}
                  >
                    <BoxArrowRight />
                    Sign Out
                  </NavDropdown.Item>
                  <NavDropdown.Item id="login-dropdown-change-password" href="/auth/change-password">
                    <Lock />
                    Change Password
                  </NavDropdown.Item>
                </NavDropdown>
              </div>
            ) : (
              <div style={navButtonGroupStyle}>
                <Nav.Link
                  href="/forums"
                  style={navButtonStyle}
                >
                  View Forums
                </Nav.Link>
                <Nav.Link
                  href="/auth/signin"
                  style={{
                    ...navButtonStyle,
                    padding: '0.7rem 2.5rem',
                  }}
                >
                  Sign In
                </Nav.Link>
              </div>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default NavBar;
