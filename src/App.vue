<template>
  <router-view v-slot="{ Component, route }">
    <main :id="route.name?.toString()">
      <component :is="Component" :key="route.path" />
    </main>
  </router-view>
</template>
