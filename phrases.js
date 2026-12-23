// Stage 6: a deck of everyday phrases
(() => {
  const DATA = {
    "Greetings": `好久不见|hǎojiǔ bú jiàn|long time no see
最近怎么样？|zuìjìn zěnmeyàng?|how have you been lately?
认识你很高兴|rènshi nǐ hěn gāoxìng|nice to meet you
周末愉快|zhōumò yúkuài|have a nice weekend
路上小心|lùshang xiǎoxīn|take care on your way
明天见|míngtiān jiàn|see you tomorrow`,
    "Polite phrases": `不好意思|bù hǎoyìsi|excuse me; sorry
没关系|méi guānxi|it doesn't matter
不客气|bú kèqi|you're welcome
麻烦你了|máfan nǐ le|sorry to trouble you
请稍等|qǐng shāo děng|please wait a moment
辛苦了|xīnkǔ le|thanks for your hard work`,
    "Shopping": `多少钱？|duōshao qián?|how much is it?
太贵了|tài guì le|that's too expensive
便宜一点儿|piányi yìdiǎnr|a bit cheaper, please
我可以试试吗？|wǒ kěyǐ shìshi ma?|may I try it on?
可以刷卡吗？|kěyǐ shuā kǎ ma?|can I pay by card?
我只是看看|wǒ zhǐshì kànkan|I'm just looking`,
    "Food & drink": `我饿了|wǒ è le|I'm hungry
请给我菜单|qǐng gěi wǒ càidān|please give me the menu
不要辣的|bú yào là de|not spicy, please
很好吃|hěn hǎochī|it's delicious
我吃饱了|wǒ chībǎo le|I'm full
请结账|qǐng jiézhàng|the bill, please`,
    "Travel": `怎么走？|zěnme zǒu?|how do I get there?
一直往前走|yìzhí wǎng qián zǒu|go straight ahead
往左拐|wǎng zuǒ guǎi|turn left
往右拐|wǎng yòu guǎi|turn right
离这儿远吗？|lí zhèr yuǎn ma?|is it far from here?
我迷路了|wǒ mílù le|I'm lost`,
    "Study & work": `我听不懂|wǒ tīng bu dǒng|I don't understand (what I hear)
请再说一遍|qǐng zài shuō yí biàn|please say it again
请说慢一点儿|qǐng shuō màn yìdiǎnr|please speak a bit slower
这个怎么说？|zhège zěnme shuō?|how do you say this?
我明白了|wǒ míngbai le|I understand now
没问题|méi wèntí|no problem`,
    "Feelings & wishes": `别担心|bié dānxīn|don't worry
太好了|tài hǎo le|that's great
祝你好运|zhù nǐ hǎoyùn|good luck
生日快乐|shēngrì kuàilè|happy birthday`
  };

  const phrases = Object.entries(DATA).flatMap(([topic, text]) =>
    text.split("\n").map(line => {
      const [hanzi, pinyin, english] = line.split("|");
      return { hanzi, pinyin, english, topic, level:"Phrases" };
    }));

  function add() {
    const have = new Set(cards.map(c => c.hanzi));
    phrases.forEach(p => { if (!have.has(p.hanzi)) cards.push(p); });
  }

  const previousHome = renderHome;
  renderHome = () => { add(); previousHome(); };
  const previousLibrary = renderLibrary;
  renderLibrary = () => { add(); previousLibrary(); };

  add();
  if (db && ["home","library"].includes(tab)) go(tab);
})();
