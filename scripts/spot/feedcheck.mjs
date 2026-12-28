import { fetchFeed } from "./lib/rss.mjs";
import { fullReport } from "./lib/report.mjs";
const F = `ynet news|https://www.ynet.co.il/Integration/StoryRss2.xml
ynet breaking|https://www.ynet.co.il/Integration/StoryRss1854.xml
ynet money|https://www.ynet.co.il/Integration/StoryRss6.xml
ynet sport|https://www.ynet.co.il/Integration/StoryRss3.xml
ynet culture|https://www.ynet.co.il/Integration/StoryRss538.xml
ynet tech|https://www.ynet.co.il/Integration/StoryRss544.xml
ynet health|https://www.ynet.co.il/Integration/StoryRss1208.xml
ynet food|https://www.ynet.co.il/Integration/StoryRss975.xml
ynet travel|https://www.ynet.co.il/Integration/StoryRss598.xml
ynet consumer|https://www.ynet.co.il/Integration/StoryRss5363.xml
ynet cars|https://www.ynet.co.il/Integration/StoryRss550.xml
walla news|https://rss.walla.co.il/feed/1
walla local|https://rss.walla.co.il/feed/2
walla money|https://rss.walla.co.il/feed/2689
walla sport|https://rss.walla.co.il/feed/3
walla culture|https://rss.walla.co.il/feed/4
walla food|https://rss.walla.co.il/feed/9
walla tech|https://rss.walla.co.il/feed/6
walla cars|https://rss.walla.co.il/feed/31
walla travel|https://rss.walla.co.il/feed/14
walla health|https://rss.walla.co.il/feed/139
walla celebs|https://rss.walla.co.il/feed/22
walla fashion|https://rss.walla.co.il/feed/24
maariv news|https://www.maariv.co.il/Rss/RssFeedsMivzakiChadashot
maariv|https://www.maariv.co.il/rss/rsschadashot
maariv sport|https://www.maariv.co.il/Rss/RssFeedsSport
maariv money|https://www.maariv.co.il/Rss/RssFeedsAsakim
maariv culture|https://www.maariv.co.il/Rss/RssFeedsTarbot
globes|https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=2
globes consumer|https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=821
globes tech|https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=594
globes realestate|https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=607
calcalist|https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml
mako news|https://rcs.mako.co.il/rss/31750a2610f26110VgnVCM1000005201000aRCRD.xml
mako israel|https://rcs.mako.co.il/rss/news-israel.xml
israel hayom|https://www.israelhayom.co.il/rss.xml
haaretz|https://www.haaretz.co.il/srv/htz---all-articles
haaretz news|https://www.haaretz.co.il/srv/rss---feedly
themarker|https://www.themarker.com/srv/tm-all-articles
geektime|https://www.geektime.co.il/feed/
one|https://www.one.co.il/cat/coop/xml/rss/newsfeed.aspx
sport5|https://www.sport5.co.il/RSS.aspx
times of israel|https://www.timesofisrael.com/feed/
zman|https://www.zman.co.il/feed/
jpost|https://www.jpost.com/rss/rssfeedsfrontpage.aspx
ice|https://www.ice.co.il/rss
srugim|https://www.srugim.co.il/feed
n12|https://www.n12.co.il/rss
kan|https://www.kan.org.il/rss
davar|https://www.davar1.co.il/feed/
bizportal|https://www.bizportal.co.il/feed
timeout|https://timeout.co.il/feed/
passportnews|https://passportnews.co.il/feed/
ias|https://www.ias.co.il/feed/
hidabroot-sci|https://davidson.weizmann.ac.il/rss.xml
hayadan|https://www.hayadan.org.il/feed
thecar|https://thecar.co.il/feed/
wheel|https://www.wheel.co.il/feed/
icar|https://www.icar.co.il/rss/
mynet|https://www.mynet.co.il/rss
BBC World|https://feeds.bbci.co.uk/news/world/rss.xml
BBC ME|https://feeds.bbci.co.uk/news/world/middle_east/rss.xml
Guardian World|https://www.theguardian.com/world/rss
Sky World|https://feeds.skynews.com/feeds/rss/world.xml
NPR|https://feeds.npr.org/1004/rss.xml
France24|https://www.france24.com/en/rss`.split("\n").map((l) => l.split("|"));
const out = await Promise.all(F.map(async ([n, u]) => {
  try {
    const it = await fetchFeed(u), a = it[0];
    if (!a) return `EMPTY ${n}`;
    const age = Math.round((Date.now() - new Date(a.date)) / 36e5);
    const rep = await fullReport(a.link).catch((e) => "");
    return `OK ${n} | ${it.length} items | newest ${age}h | summary ${(a.summary || "").length} | report ${(rep || "").length} | ${a.title.slice(0, 60)}`;
  } catch (e) { return `FAIL ${n}: ${String(e.message).slice(0, 70)}`; }
}));
console.log(out.sort().join("\n"));
process.exit(0);
