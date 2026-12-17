<template>
  <div class="home">
    <section>
      <h1><img :src="logo" alt="Baba Is You"></h1>
      <nav>
        <router-link class="key primary" :to="{ name: 'Level' }">Start</router-link>
        <div class="links">
          <a href="https://babaiswiki.fandom.com/wiki/Baba_Is_You_Wiki" rel="noreferrer noopener" target="_blank">Wiki</a>
          <a href="https://github.com/rounakdatta/BaBaIsYou" rel="noreferrer noopener" target="_blank">GitHub</a>
        </div>
      </nav>
    </section>
    <footer>
      <p>Original game by Arvi Teikari</p>
      <p>
        Web version by
        <a href="https://xcc.tw" rel="noreferrer noopener" target="_blank">TU Xanonymous</a> &amp;
        <a href="https://ricky-hu.com" rel="noreferrer noopener" target="_blank">RickyHu</a>
      </p>
    </footer>
  </div>
</template>

<script lang="ts" setup>
  import logo from '@/assets/images/BaBaIsYou.webp'
</script>

<style lang="scss" scoped>
  .home {
    min-height: 100%;
    display: flex;
    flex-direction: column;
    text-align: center;
    background: linear-gradient(#09080e55, #09080e99 65%, #09080efa),
      url('@/assets/images/animation-bg.webp') center, #080808;
  }

  section {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: clamp(1rem, 8vh, 5rem);
    padding-block: 1rem;
  }

  img { width: min(90vw, 40rem, 115vh); }
  nav { width: min(64vw, 14rem); }
  .primary { font-size: 1.25rem; min-height: 56px; }
  .links {
    display: flex;
    margin-top: 0.75rem;
    font-weight: 700;
    a { flex: 1; padding: 0.8rem 0; }
  }

  footer {
    padding: 0.75rem;
    color: #cdc9d6;
    font-size: clamp(0.75rem, 3.5vw, 0.9rem);
    line-height: 1.9;
    a { color: white; text-decoration: underline; text-underline-offset: 3px; }
  }

  @media (orientation: landscape) and (max-height: 500px) {
    section { flex-direction: row; gap: 6vw; }
    img { width: 50vw; }
    nav { width: min(32vw, 13rem); }
    footer { padding: 0.25rem; }
  }
</style>
