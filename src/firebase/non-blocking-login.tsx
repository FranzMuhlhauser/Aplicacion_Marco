'use client';
import { FirebaseError } from 'firebase/app';
import {
  Auth,
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  UserCredential,
} from 'firebase/auth';

/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance: Auth): void {
  signInAnonymously(authInstance).catch((error) => {
    console.error('Anonymous sign in failed:', error);
  });
}

/** Initiate email/password sign-up (non-blocking). */
export function initiateEmailSignUp(
  authInstance: Auth,
  email: string,
  password: string,
  onSuccess?: (userCredential: UserCredential) => void,
  onError?: (error: any) => void
): void {
  createUserWithEmailAndPassword(authInstance, email, password)
    .then(onSuccess)
    .catch((error) => {
      console.error('Sign up failed:', error);
      onError?.(error);
    });
}

/** 
 * Attempts to sign in a user with email and password.
 * This function ONLY attempts to sign in and does NOT create a new user.
 */
export function initiateEmailSignIn(
  authInstance: Auth,
  email: string,
  password: string,
  onSuccess?: (userCredential: UserCredential) => void,
  onError?: (error: any) => void
): void {
  signInWithEmailAndPassword(authInstance, email, password)
    .then(onSuccess)
    .catch((signInError: FirebaseError) => {
      // For any sign-in error, report it via the onError callback.
      // This includes 'auth/invalid-credential', 'auth/user-not-found', etc.
      console.error('Sign in failed:', signInError);
      onError?.(signInError);
    });
}
