<template>
    <h1>Login</h1>
    <p>Enter your email and password to login.</p>

<button @click="switchIp">Switch IP</button>
<p>Current simulated IP: {{ simulatedIp }}</p>

    <UserInputs
    v-model:email="email"
    v-model:password="password"
    submit-label="Login"
    :disabled="isBlocked"
    :buttonDisabled="isBlocked"
    @submit="loginUser"
    />

    <Feedback :message="message" :isBlocked="isBlocked" :remainingSeconds="remainingSeconds" />
<p v-if="currentIp">Current IP: {{ currentIp }}</p>

    <p><a href="/createUser.html">Don't have an account? Create one</a></p>
    <p><a href="/index.html">Back to Home</a></p>
</template>

<script setup>
import { onUnmounted, ref } from 'vue';
import UserInputs from './components/UserInputs.vue';
import Feedback from './components/Feedback.vue';
import { AUTH_MESSAGES } from './javascript/configs';
import { AUTH_ENDPOINTS } from './javascript/configs';
import { LOGIN_LOCK_RULES } from './javascript/configs';
import { IP_RULES } from './javascript/configs';
import { useLockout } from './javascript/lockout';

const email = ref('');
const password = ref('');
const message = ref('');
const currentIp = ref('');
const simulatedIpList = IP_RULES.simulatedIps;
const simulatedIpIndex = ref(0);
const simulatedIp = ref(simulatedIpList[0])

const { isBlocked, remainingSeconds, successReset, recordFailedAttempt, resetLockout, dispose } = useLockout(LOGIN_LOCK_RULES)

function switchIp() {
  simulatedIpIndex.value = (simulatedIpIndex.value + 1) % simulatedIpList.length;
  simulatedIp.value = simulatedIpList[simulatedIpIndex.value];
  resetLockout();
  message.value = ''
}

async function loginUser() {
  if (!email.value.trim() || !password.value.trim()) {
    message.value = AUTH_MESSAGES.requiredCredentials
    return
  }

  try {
    const response = await fetch(AUTH_ENDPOINTS.login, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.value, password: password.value, ip: simulatedIp.value })
    });

    if (response.ok) {
      message.value = AUTH_MESSAGES.loginSuccessful;
      email.value = '';
      password.value = '';
      successReset();
    } else {
      await response.json().catch(() => {});
      message.value = recordFailedAttempt(AUTH_MESSAGES.invalidEmailOrPassword);
    }
  } catch (error) {
    message.value = AUTH_MESSAGES.networkError;
  }
}

onUnmounted(() => {
  dispose();
});

</script>