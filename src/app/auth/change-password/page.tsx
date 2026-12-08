'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useSession } from 'next-auth/react'; // v5 compatible
import { yupResolver } from '@hookform/resolvers/yup';
import * as Yup from 'yup';
import swal from 'sweetalert';
import { Alert, Card, Col, Container, Button, Form, Row, Spinner } from 'react-bootstrap';
import { Lock } from 'react-bootstrap-icons';
import { changePassword } from '@/lib/dbActions';

type ChangePasswordForm = {
  oldpassword: string;
  password: string;
  confirmPassword: string;
  // acceptTerms: boolean;
};

const validationSchema = Yup.object().shape({
  oldpassword: Yup.string().required('Current password is required'),
  password: Yup.string()
    .required('New password is required')
    .min(6, 'Password must be at least 6 characters')
    .max(40, 'Password must not exceed 40 characters'),
  confirmPassword: Yup.string()
    .required('Please confirm your new password')
    .oneOf([Yup.ref('password')], 'Passwords do not match'),
});

/** The change password page. */
const ChangePassword = () => {
  const { data: session, status } = useSession();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const email = session?.user?.email || '';
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordForm>({
    resolver: yupResolver(validationSchema),
  });

  const onSubmit = async (data: ChangePasswordForm) => {
    setError('');
    setLoading(true);

    try {
      const result = await changePassword({
        email,
        oldpassword: data.oldpassword,
        password: data.password,
      });
      if (result.error) {
        setError(result.error);
        return;
      }

      await swal('Password Changed', 'Your password has been changed', 'success', { timer: 2000 });
      reset();
    } catch {
      setError('Unable to change your password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading') {
    return (
      <main className="py-5">
        <Container>
          <Row className="justify-content-center">
            <Col className="d-flex align-items-center justify-content-center gap-2 text-muted">
              <Spinner animation="border" role="status" size="sm" />
              <span>Loading account...</span>
            </Col>
          </Row>
        </Container>
      </main>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <main className="py-5">
        <Container>
          <Row className="justify-content-center">
            <Col xs={12} md={8} lg={5}>
              <Card className="shadow-sm border-0 text-center">
                <Card.Body className="p-4">
                  <h1 className="h3 mb-3">Sign in required</h1>
                  <p className="text-muted">Please sign in before changing your password.</p>
                  <Link className="btn btn-success" href="/auth/signin">
                    Sign In
                  </Link>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </main>
    );
  }

  return (
    <main className="py-5">
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} md={8} lg={5}>
            <Card className="shadow-sm border-0">
              <Card.Header className="text-white text-center py-4" style={{ backgroundColor: '#075338' }}>
                <Lock aria-hidden="true" size={28} className="mb-2" />
                <h1 className="h2 mb-1">Change Password</h1>
                <p className="mb-0">Keep your Manoa Forums account secure</p>
              </Card.Header>

              <Card.Body className="p-4">
                {error && (
                  <Alert variant="danger" role="alert">
                    {error}
                  </Alert>
                )}

                <Form onSubmit={handleSubmit(onSubmit)}>
                  <Form.Group className="mb-3" controlId="change-password-current">
                    <Form.Label>Current Password</Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="Enter your current password"
                      autoComplete="current-password"
                      isInvalid={!!errors.oldpassword}
                      {...register('oldpassword')}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.oldpassword?.message}
                    </Form.Control.Feedback>
                  </Form.Group>

                  <Form.Group className="mb-3" controlId="change-password-new">
                    <Form.Label>New Password</Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="Create a new password"
                      autoComplete="new-password"
                      isInvalid={!!errors.password}
                      {...register('password')}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.password?.message}
                    </Form.Control.Feedback>
                    <Form.Text className="text-muted">
                      Use 6–40 characters.
                    </Form.Text>
                  </Form.Group>

                  <Form.Group className="mb-4" controlId="change-password-confirm">
                    <Form.Label>Confirm New Password</Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="Confirm your new password"
                      autoComplete="new-password"
                      isInvalid={!!errors.confirmPassword}
                      {...register('confirmPassword')}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.confirmPassword?.message}
                    </Form.Control.Feedback>
                  </Form.Group>

                  <div className="d-grid gap-2">
                    <Button type="submit" variant="success" className="py-2" disabled={loading}>
                      {loading ? 'Changing Password...' : 'Change Password'}
                    </Button>
                    <Button type="button" variant="outline-secondary" disabled={loading} onClick={() => reset()}>
                      Reset
                    </Button>
                  </div>
                </Form>
              </Card.Body>

              <Card.Footer className="text-center py-3">
                <Link href="/profile">Back to My Profile</Link>
              </Card.Footer>
            </Card>
          </Col>
        </Row>
      </Container>
    </main>
  );
};

export default ChangePassword;
