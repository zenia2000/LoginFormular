<template>
    <h1>Create User</h1>
    
    <UserInputs
    v-model:email="email"
    v-model:password="password"
    submit-label="Create Account"
    @submit="createUser"
    />

    <Feedback :message="message" />

    <p><a href="/loginUser.html">Already have an account? Log in</a></p>
    <p><a href="/index.html">Back to Home</a></p>
</template>

<script setup>
import { ref } from 'vue';
import UserInputs from './components/UserInputs.vue';
import Feedback from './components/Feedback.vue';
import { AUTH_MESSAGES } from './javascript/configs';
import { AUTH_ENDPOINTS } from './javascript/configs';
import { EMAIL_RULES } from './javascript/configs';
import { PASSWORD_RULES } from './javascript/configs';

const email = ref('');
const password = ref('');
const message = ref('');

async function createUser() {
	if (!email.value.trim() || !password.value.trim()) {
		message.value = AUTH_MESSAGES.requiredCredentials
		return
	}

	if (!EMAIL_RULES.regex.test(email.value.trim())) {
		message.value = AUTH_MESSAGES.invalidEmailFormat
		return
	}

	if (password.value.length < PASSWORD_RULES.minLength) {
		message.value = AUTH_MESSAGES.passwordMinLength(PASSWORD_RULES.minLength)
		return
	}

  try {
    const response = await fetch(AUTH_ENDPOINTS.register, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.value, password: password.value })
    });


    if (response.ok) {
      message.value = AUTH_MESSAGES.userCreated;
      email.value = '';
      password.value = '';
    } else {
      const errorData = await response.json();
      message.value = errorData.message || AUTH_MESSAGES.registerFailed;
    }
  } catch (error) {
    message.value = AUTH_MESSAGES.networkError;
  }
}
</script>