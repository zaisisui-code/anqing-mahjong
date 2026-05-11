<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script>
export default {
  name: 'App'
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Microsoft YaHei', sans-serif;
  background: linear-gradient(135deg, #1a3a2f 0%, #2d5a4a 100%);
  min-height: 100vh;
  color: #fff;
}

#app {
  width: 100%;
  height: 100vh;
}
</style>