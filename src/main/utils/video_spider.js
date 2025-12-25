const { ReadableStream } = require('web-streams-polyfill');
global.ReadableStream = ReadableStream;
const axios = require('axios');
const cheerio = require('cheerio');
const { unescape } = require('querystring');


async function restoreUrl(text) {
    const patternChi = /[\u4e00-\u9fa5]+/;  // Match any Chinese characters
    const match = patternChi.test(text);

    if (match || text.includes('com/f')) {
        const pattern = /https?:\/\/(?:[-\w.]|(?:%[\da-fA-F]{2}))+[/\w .-]*\/?\??(?:[-\w&=]*#?)?/;
        const oriUrl = text.match(pattern)[0];
        console.log(oriUrl)
        const httpHeaders = {
            'Accept': '*/*',
            'Connection': 'keep-alive',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'
        };

        try {
            const resp = await axios.get(oriUrl, {
                headers: httpHeaders,
                timeout: 10000,
                maxRedirects: 5
            });
            return resp.request.res.responseUrl || oriUrl;
        } catch (e) {
            return text;
        }
    } else {
        return text;
    }
}

async function urlSpider(url) {
    if (url.includes('douyin')) {
        const videoId = url.match(/\d+/g).reduce((a, b) => a.length > b.length ? a : b);
        console.log('抖音video_id:', videoId);

        const headers = {
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
        };

        const resUrl = `https://www.douyin.com/discover?modal_id=${videoId}`;

        try {
            const response = await axios.get(resUrl, { headers, httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false }) });

            const $ = cheerio.load(response.data);
            const videoInfo = $('#RENDER_DATA').html();
            const htmlData = unescape(videoInfo);
            const jsonData = JSON.parse(htmlData);
            // console.log(jsonData)
            const video_url1 = jsonData.app.videoDetail.video.playAddr[1].src;
            const video_url2 = jsonData.app.videoDetail.video.playAddr[0].src;
            let video_url = '';
            if (video_url1 && video_url1.includes('/v3')) {
                video_url = video_url1;
            } else {
                video_url = video_url2;
            }

            const photo_ll = [];
            if (!video_url.includes('/v3')) {
                video_url = '';
                const images = jsonData.app.videoDetail.images;
                for (const image of images) {
                    const photo = image.urlList[0];
                    photo_ll.push(photo);
                }
            } else {
                const photo = jsonData.app.videoDetail.video.dynamicCover;
                photo_ll.push(photo);
            }

            const photoUrl = photo_ll;
            const caption = jsonData.app.videoDetail.desc;
            const timestamp = jsonData.app.videoDetail.createTime;
            const duration = jsonData.app.videoDetail.video.duration;
            const commentCount = jsonData.app.videoDetail.stats.commentCount;
            const likeCount = jsonData.app.videoDetail.stats.diggCount;
            const shareCount = jsonData.app.videoDetail.stats.shareCount;
            const viewCount = jsonData.app.videoDetail.stats.playCount;
            const collectedCount = jsonData.app.videoDetail.stats.collectCount;
            const authorName = jsonData.app.videoDetail.authorInfo.nickname;

            const tags = jsonData.app.videoDetail.textExtra.map(challenge => challenge.hashtagName);

            const now = new Date();
            const nowTime = now.toISOString().replace('T', ' ').replace(/\..+/, '');
            const localTime = new Date(timestamp * 1000);
            const publishTime = localTime.toISOString().replace('T', ' ').replace(/\..+/, '');

            return {
                video_id: videoId,
                video_url: video_url,
                photo_url: photoUrl,
                page_url: resUrl,
                author_name: authorName,
                tags: tags,
                caption: caption.replace(/\n|\r|\t|\xa0/g, ' ').trim(),
                duration: String(duration).slice(0, -3),
                commentCount: commentCount,
                likeCount: likeCount,
                shareCount: shareCount,
                viewCount: viewCount,
                collectedCount: collectedCount,
                publishTime: publishTime,
                spiderTime: nowTime,
                platform: 'douyin.com'
            };
        } catch (err) {
            console.error("Douyin spider error:", err);
            return null;
        }
    }
    else if (url.includes('kuaishou')) {
        let videoId;
        if (url.includes('?')) {
            videoId = url.substring(url.lastIndexOf('short-video/') + 12, url.lastIndexOf('?'));
        } else {
            videoId = url.substring(url.lastIndexOf('short-video/') + 12);
        }
        console.log('快手video_id:', videoId);

        try {
            // First request to get cookies
            const session = axios.create({
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                },
                withCredentials: true
            });

            await session.get('https://www.kuaishou.com');

            // Second request to get video page
            const response = await axios.get(url, {
                headers: {
                    "Cookie": "kpf=PC_WEB; clientid=3; did=web_838fd12c45d756419a786dc979e7a41c; kwpsecproductname=kuaishou-vision; didv=1758593651433; kwpsecproductname=kuaishou-vision; userId=2286944695; kuaishou.server.webday7_st=ChprdWFpc2hvdS5zZXJ2ZXIud2ViZGF5Ny5zdBKwAQeHbTdZ59QqG5991kSokhwAvwog8-9ZOuef57ITGKYjgVHEZDX52TDoIZ2xUFK5GwKJhg0JE_DxfeD5C5FoK8luzGUDalsDdyBtfhUeUuzPEv-N4MsT2WKcf5dichoDK8uAm8Plldru8tHTCLXp4J-9V2QgbCjtLhD9oqmG_K0Qh1TH6Y372Kq5HYTykVhOCw3nDylc7t2iOSSPdqGxsDD7z6QSFPpZHLJW0YDocHVlGhKFbZIQPBqwmm2qxNndD6tYkp4iII7-NeyrIKKaBwTqiW6ZhxlhcIx8aP03keRsGXBEff2TKAUwAQ; kuaishou.server.webday7_ph=72407bf9ca5e60eea659af14245adc092748; ktrace-context=1|MS44Nzg0NzI0NTc4Nzk2ODY5LjY2MTQyMjQ1LjE3NjUzMzIyOTY5MzAuNDcyOTM4ODc=|MS44Nzg0NzI0NTc4Nzk2ODY5Ljk2NzE5MjM2LjE3NjUzMzIyOTY5MzAuNDcyOTM4ODg=|0|webservice-user-growth-node|webservice|true|src-Js; kwssectoken=vG0MwbSilWsTYROrWel6uWA3w0Oaf4C3kqP/Zz0weIt7DDa6kDeoAt2wbQzV0haRKt7IJ1CNiI9lZXHifjOSsA==; kwscode=04dc103d63222cfdfec0057c058fb1c4c5f2eb14eefcce98b2a503578e5f8431; kwfv1=PnGU+9+Y8008S+nH0U+0mjPf8fP08f+98f+nLlwnrIP9+Sw/ZFGfzY+eGlGf+f+e4SGfbYP0QfGnLFwBLU80mYG9L7wBH9PfrUwBrEG9LUG0SjG/q7+0ZU+ALF+Bzj80cU+e4S8frI8fQD+0pf8eQjP0QS+/L7G04j80m0w/HlPBH9GfGMwBbS+AHlwnc9wnQSweclP/rhPn+080+S+fpYPW==; kpn=KUAISHOU_VISION",
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36'
                },
                httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false }),
                timeout: 5000
            });

            const html = response.data;

            // Extract video info from script tag
            const apolloStateMatch = html.match(/<script>window\.__APOLLO_STATE__=(.*?);\(function\(\)/);
            if (!apolloStateMatch) {
                throw new Error('Could not find Apollo State in HTML');
            }

            let videoInfo = apolloStateMatch[1];
            // Handle the case where there might be an extra [0] in the match
            if (videoInfo.startsWith('[') && videoInfo.endsWith(']')) {
                videoInfo = JSON.parse(videoInfo)[0];
            }

            // Decode and parse JSON
            const htmlData = unescape(videoInfo);
            const jsonData = JSON.parse(htmlData);
            // console.log(jsonData)

            const videoKey = `VisionVideoDetailPhoto:${videoId}`;
            const videoInfoObj = jsonData.defaultClient[videoKey];

            if (!videoInfoObj) {
                throw new Error('Could not find video information in Apollo State');
            }

            const videoUrl = videoInfoObj.photoUrl;
            const photoUrl = videoInfoObj.coverUrl;
            const duration = videoInfoObj.duration;
            let caption = videoInfoObj.caption;
            const likeCount = videoInfoObj.realLikeCount;
            let timestamp = videoInfoObj.timestamp;
            const viewCount = videoInfoObj.viewCount;

            let tags = [];
            if (caption && caption.includes('#')) {
                tags = caption.split('#').slice(1).map(s => s.trim());
            }

            const now = new Date();
            const nowTime = now.toISOString().replace('T', ' ').replace(/\..+/, '');

            // Convert timestamp to seconds and then to local time
            timestamp = timestamp / 1000;
            const publishTime = new Date(timestamp * 1000).toISOString().replace('T', ' ').replace(/\..+/, '');

            // Clean caption
            if (caption) {
                caption = caption.trim()
                    .replace(/\n/g, '')
                    .replace(/\r/g, '')
                    .replace(/\t/g, '')
                    .replace(/\xa0/g, ' ');
            }

            const item = {
                video_id: videoId,
                video_url: videoUrl,
                photo_url: photoUrl,
                page_url: url,
                tags: tags,
                caption: caption,
                duration: String(duration).slice(0, -3),
                likeCount: likeCount,
                viewCount: viewCount,
                publishTime: publishTime,
                spiderTime: nowTime,
                platform: 'kuaishou.com'
            };

            return item;
        } catch (error) {
            console.error('Error extracting video info:', error);
            throw error;
        }
    }
    else if (url.includes('xiaohongshu')) {
        let videoId = url.substring(url.indexOf('explore/') + 8, url.indexOf('?'));
        if (videoId.includes('/')) {
            videoId = videoId.substring(videoId.lastIndexOf('/') + 1);
        }

        console.log('小红书video_id:', videoId);
        const headers = {
            "cookie": "gid=yYi8q0DdYqqyyYi8q0DdqvxvfJKlFTMAySTV7fSSJDVMx728fd6vEE888q2KJYK82WJf00jW; x-user-id-creator.xiaohongshu.com=5ff42218000000000100a3d4; customerClientId=713498989743138; x-user-id-ruzhu.xiaohongshu.com=6367a1ba000000001f016a58; abRequestId=cd414284-1d6b-5d06-acef-ed53e8f4ab7b; a1=1965b8d54ba4s5vfzb1ogudj3k61d0p49g20jy4ko50000327205; webId=6f34aeb85923854d8f9cb8ae03efce74; xsecappid=xhs-pc-web; web_session=0400698e80615056f3829992343b4b2cd4afa3; webBuild=4.84.2; loadts=1762222229884; unread={%22ub%22:%226905e4f20000000005030c99%22%2C%22ue%22:%2269081b1d0000000005039270%22%2C%22uc%22:25}; acw_tc=0a00d62217623101296211170eda801888734e7a73e57638ce4f215818cafd; websectiga=3fff3a6f9f07284b62c0f2ebf91a3b10193175c06e4f71492b60e056edcdebb2; sec_poison_id=b949363f-8672-4d24-b558-c51652f77359",
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
        };

        try {
            const response = await axios.get(url, { headers, httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false }) });
            const html = response.data;
            const videoInfo = html.match(/window\.__INITIAL_STATE__=(.*?)<\/script>/)[1];
            const htmlData = unescape(videoInfo).replace(/undefined/g, '"undefined"');
            const jsonData = JSON.parse(htmlData);

            let photo_ll = [];
            let video_url = '';
            let duration = '';

            try {
                video_url = jsonData.note.noteDetailMap[videoId].note.video.media.stream.h264[0].masterUrl;
                duration = jsonData.note.noteDetailMap[videoId].note.video.media.stream.h264[0].duration;
                let photo_url = jsonData.note.noteDetailMap[videoId].note.imageList[0].urlDefault;
                photo_ll.push(photo_url);
            } catch (error) {
                let imageList = jsonData.note.noteDetailMap[videoId].note.imageList;
                for (let image of imageList) {
                    let photo = image.urlDefault;
                    photo_ll.push(photo);
                }
            }

            const videoDetail = jsonData.note.noteDetailMap[videoId].note;
            const title = videoDetail.title;
            let desc = videoDetail.desc;
            let caption = title + desc.replace(/\ufeff/g, "").replace(/\[话题\]#/g, "");
            const timestamp = videoDetail.lastUpdateTime;
            let likeCount = videoDetail.interactInfo.likedCount;
            let collectedCount = videoDetail.interactInfo.collectedCount;
            let commentCount = videoDetail.interactInfo.commentCount;
            let shareCount = videoDetail.interactInfo.shareCount;
            const authorName = videoDetail.user.nickname;

            const tags = videoDetail.tagList.map(tag => tag.name);

            const now = new Date();
            const nowTime = now.toISOString().replace('T', ' ').replace(/\..+/, '');
            const localTime = new Date(timestamp);
            const publishTime = localTime.toISOString().replace('T', ' ').replace(/\..+/, '');

            // Convert Chinese numbers to digits
            const convertCount = (count) => {
                return Number(count.replace(/千/g, '000')
                    .replace(/万/g, '0000')
                    .replace(/\+/g, ''));
            };

            return {
                video_id: videoId,
                video_url: video_url,
                photo_url: photo_ll,
                page_url: url,
                tags: tags,
                author_name: authorName,
                caption: caption.replace(/\n|\r|\t|\xa0|\ufeff /g, '').trim(),
                duration: String(duration).slice(0, -3),
                likeCount: convertCount(likeCount),
                collectedCount: convertCount(collectedCount),
                commentCount: convertCount(commentCount),
                shareCount: convertCount(shareCount),
                publishTime: publishTime,
                spiderTime: nowTime,
                platform: 'xhs'
            };
        } catch (err) {
            console.error("Xiaohongshu spider error:", err);
            return null;
        }
    }
    else if (url.includes('bilibili')) {
        let videoId;
        if (url.includes('/?')) {
            videoId = url.substring(url.lastIndexOf('video/') + 6, url.lastIndexOf('/'));
        }
        else if (url.includes('?')) {
            videoId = url.substring(url.lastIndexOf('video/') + 6, url.lastIndexOf('?'));
        }
        else {
            videoId = url.substring(url.lastIndexOf('video/') + 6);
        }
        console.log('B站video_id:', videoId);
        const pageUrl = `https://www.bilibili.com/video/${videoId}/`;

        const headers = {
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36"
        };

        try {
            const resPage = await axios.get(pageUrl, { headers, httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false }) });
            const htmlPage = resPage.data;
            const dataPages = htmlPage.match(/window\.__INITIAL_STATE__=(.*?);\(function\(\)\{var/)[1];
            const dataPage = JSON.parse(dataPages);

            const caption = dataPage.videoData.title;
            const aid = dataPage.videoData.aid;
            const bvid = dataPage.videoData.bvid;
            const cid = dataPage.videoData.cid;
            const videoUrl = `https://player.bilibili.com/player.html?isOutside=true&aid=${aid}&bvid=${bvid}&cid=${cid}&p=1`;
            const photoUrl = dataPage.videoData.pic;
            const tags = dataPage.rcmdTabNames;
            const duration = dataPage.videoData.duration;
            const timestamp = dataPage.videoData.pubdate;
            const viewCount = dataPage.videoData.stat.view;
            const likeCount = dataPage.videoData.stat.like;
            const collectedCount = dataPage.videoData.stat.favorite;
            const commentCount = dataPage.videoData.stat.reply;
            const shareCount = dataPage.videoData.stat.share;
            const authorName = dataPage.videoData.owner.name;

            const now = new Date();
            const nowTime = now.toISOString().replace('T', ' ').replace(/\..+/, '');
            const localTime = new Date(timestamp * 1000);
            const pagetime = localTime.toISOString().replace('T', ' ').replace(/\..+/, '');

            return {
                video_id: videoId,
                page_url: pageUrl,
                video_url: videoUrl,
                photo_url: photoUrl,
                tags: tags,
                author_name: authorName,
                duration: duration,
                likeCount: likeCount,
                viewCount: viewCount,
                collectedCount: collectedCount,
                commentCount: commentCount,
                shareCount: shareCount,
                publishTime: pagetime,
                spiderTime: nowTime,
                caption: caption.replace(/\n|\r|\t|\xa0/g, ' ').trim(),
                platform: 'bilibili.com'
            };
        } catch (err) {
            console.error("Bilibili spider error:", err);
            return null;
        }
    }
}

async function main(text) {
    const url = await restoreUrl(text);
    console.log(url);
    let item = await urlSpider(url);
    return item
}

export default main;
/*
// Example usage
(async () => {
    // const text = "https://www.xiaohongshu.com/explore/690832dc0000000007009afa?xsec_token=ABIt8WDkJvBZObCZbmW-0mkbdV1FTvd6VSPkPVmN2cDzk=&xsec_source=pc_feed"
    // const text = "https://www.xiaohongshu.com/explore/68fd783800000000040113a0?xsec_token=ABP5Y1XhzgTbKh_XSnoO2QkKJ5fnsxaHJo85TfSa_g0f4=&xsec_source=pc_feed"

    // const text = 'https://www.kuaishou.com/short-video/3xrwq8vs8tsp99u?authorId=3x9vftzzs5v7uxq&streamSource=find&area=homexxbrilliant';
    // const text = 'https://www.kuaishou.com/short-video/3x2uvg49529ypsy?authorId=3xkfbwbdrtgd4rc&streamSource=find&area=homexxbrilliant';
    // const text = 'https://v.kuaishou.com/sJwQGF 跟飞总混，吃香的喝辣的，北京饭店都给安排上了😄，下一站东北三省';
    const text = 'https://v.kuaishou.com/Jti4dN5b 三轮车遇婚车主动退让大哥下车把自己车推翻指挥婚车通过 车主：跑下车给大哥包了红包 该作品在快手被播放过1,962.4万次，点击链接，打开【快手】直接观看！';
    // const text = 'https://www.kuaishou.com/f/X-6Q7zDJw6a0r17k';

    // const text = 'https://www.douyin.com/user/MS4wLjABAAAAbKhYK-UfdGqmxK5NxfCsE7SKgVyXKPhVjOYsovbIjV90JMJpGwmVa5skbxoExugU?from_tab_name=main&modal_id=7491134221654838586&vid=7490808009833106745';
    // const text = 'https://www.douyin.com/discover?modal_id=7501185351650659622';
    // const text = 'https://www.douyin.com/discover?modal_id=7492385366733851956';
    // const text = 'https://www.douyin.com/discover?modal_id=7465731485404810522';
    // const text = 'https://www.douyin.com/jingxuan?modal_id=7576508637716270382';
    // const text = 'https://www.douyin.com/jingxuan?modal_id=7567315657681145134';
    // const text = 'https://www.douyin.com/jingxuan?modal_id=7568682776255300450';
    // const text = '4.38 复制打开抖音，看看【女神进化论的作品】劝大家尽早用无人兜底的态度过一生 # 认知觉醒 #... https://v.douyin.com/06lc9cVkBLc/ 01/13 UYZ:/ e@B.TY';

    // const text = '【美国刹不住的贸易逆差，根本原因是什么?-哔哩哔哩】 https://b23.tv/4OlKb1o';
    // const text = 'https://www.bilibili.com/video/BV1aAdnYoEJA/?spm_id_from=333.1387.homepage.video_card.click&vd_source=21a47447d7411a30000647b4a97ea316';

    const item = await main(text);
    console.log(item);


})();
*/