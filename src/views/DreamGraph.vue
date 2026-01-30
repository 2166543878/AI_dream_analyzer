<template>
  <div class="dream-graph-view">
    <DreamGraph />
  </div>
</template>

<script setup lang="ts">
import DreamGraph from '../components/DreamGraph.vue';
</script>

<style scoped lang="scss">
.dream-graph-view {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
}
</style>
