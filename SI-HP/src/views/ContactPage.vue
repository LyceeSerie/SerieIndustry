<template>
  <div class="contact-page">
    <p class="contact-introduction">
      Serie Industryの公式連絡先です。各リンクは記載された外部サービスの公式プロフィールを開きます。
      当サイトからパスワード、認証コード、ソフトウェアのインストールを求めることはありません。
    </p>

    <div class="contact-grid">
      <ContactCard icon="/contact-icons/x.svg"
        title="Twitter" id="@zerry_furai" url="https://x.com/zerry_furai" />

      <ContactCard
        icon="/contact-icons/discord.svg"
        title="Discord" id="@lserie"
        note="招待リンクは使用していません。Discord内のユーザー検索で @lserie を検索してください。" />

      <ContactCard icon="/contact-icons/mail.svg" title="Email" id="LyceeSerie@gmail.com" url="mailto:LyceeSerie@gmail.com" />

      <ContactCard
        icon="/contact-icons/bluesky.svg"
        title="BlueSky" id="@serieindustry.com" url="https://bsky.app/profile/serieindustry.com" />

      <ContactCard
        icon="/contact-icons/misskey.svg"
        title="Misskey.io" id="@lyc" url="https://misskey.io/@lyc" />

      <ContactCard icon="/contact-icons/vrchat.svg" title="VRChat" id="芹井りせ（Lycee）"
        url="https://vrchat.com/home/user/usr_baf97a69-5a4e-4162-9fbb-ba4a2b79854c" />
    </div>
  </div>
</template>

<script setup>
import ContactCard from './components/ContactCard.vue'
</script>

<style scoped>
.contact-page {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

.contact-introduction {
  box-sizing: border-box;
  width: min(100%, 860px);
  margin: 0 0 24px;
  padding: 14px 18px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #f9fafb;
  color: #374151;
  line-height: 1.7;
}

.contact-grid {
  display: grid;
  gap: 8px;
  justify-content: center;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
}

@media (max-width: 999px) {
  .contact-grid {
    grid-template-columns: 1fr;
    /* 1列 */
  }
}

@media (min-width: 1000px) and (max-width: 1399px) {
  .contact-grid {
    grid-template-columns: repeat(2, 1fr);
    /* 2列 */
  }
}

@media (min-width: 1400px) {
  .contact-grid {
    grid-template-columns: repeat(3, 1fr);
    /* 3列 */
  }
}

@media (max-width: 768px) {
  .contact-page {
    padding-top: 40px;
    padding-right: 16px;
    padding-left: 16px;
    width: 100%;
    box-sizing: border-box;
  }
}
</style>
