const axios = require('axios');
const cheerio = require('cheerio');
const emojiRegex = require('emoji-regex');
const { HttpsProxyAgent } = require('https-proxy-agent');
const { execSync } = require('child_process');

// Proxy configuration - using local proxy at 127.0.0.1:7890
const PROXY_CONFIG = {
    host: '127.0.0.1',
    port: 7890,
    protocol: 'http'
};

// Create a proxy agent
// const proxyAgent = new HttpsProxyAgent(`http://${PROXY_CONFIG.host}:${PROXY_CONFIG.port}`);

// Configure axios to use the proxy agent
const axiosInstance = axios.create({
    // httpsAgent: proxyAgent,
    // httpAgent: proxyAgent,
    timeout: 10000
});


// Helper function to remove emojis
function removeEmojis(text) {
    const regex = emojiRegex();
    return text.replace(regex, '');
}

async function restoreUrl(text) {
    const chinesePattern = /[\u4e00-\u9fa5]+/;
    const urlPattern = /https?:\/\/(?:[-\w.]|(?:%[\da-fA-F]{2}))+[/\w .-]*\/?\??(?:[-\w&=]*#?)?/;

    let url = text;

    if (chinesePattern.test(text)) {
        const matches = text.match(urlPattern);
        if (matches && matches.length > 0) {
            const oriUrl = matches[0];
            try {
                const response = await axiosInstance.get(oriUrl, {
                    headers: {
                        'Accept': '*/*',
                        'Connection': 'keep-alive',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/53.0.2785.116 Safari/537.36'
                    },
                    maxRedirects: 10
                });
                url = response.request.res.responseUrl || oriUrl;
            } catch (e) {
                console.error('Error restoring URL:', e.message);
            }
        }
    }

    if (url.includes('youtu.be')) {
        try {
            const response = await axiosInstance.get(url, {
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
                }
            });
            url = response.request.res.responseUrl || url;
        } catch (e) {
            console.error('Error expanding youtu.be URL:', e.message);
        }
    }

    return url;
}

async function urlSpider(url) {
    const now = new Date();
    const nowTime = now.toISOString().replace('T', ' ').replace(/\..+/, '');

    if (url.includes('x.com')) {
        const videoId = url.match(/\d+/g).reduce((a, b) => a.length > b.length ? a : b);
        console.log("推特的video_id：", videoId);

        const resUrl = `https://api.x.com/graphql/Vg2Akr5FzUmF0sTplA5k6g/TweetResultByRestId?variables=%7B%22tweetId%22%3A%22${videoId}%22%2C%22withCommunity%22%3Afalse%2C%22includePromotedContent%22%3Afalse%2C%22withVoice%22%3Afalse%7D&features=%7B%22creator_subscriptions_tweet_preview_api_enabled%22%3Atrue%2C%22premium_content_api_read_enabled%22%3Afalse%2C%22communities_web_enable_tweet_community_results_fetch%22%3Atrue%2C%22c9s_tweet_anatomy_moderator_badge_enabled%22%3Atrue%2C%22responsive_web_grok_analyze_button_fetch_trends_enabled%22%3Afalse%2C%22responsive_web_grok_analyze_post_followups_enabled%22%3Afalse%2C%22responsive_web_jetfuel_frame%22%3Afalse%2C%22responsive_web_grok_share_attachment_enabled%22%3Atrue%2C%22articles_preview_enabled%22%3Atrue%2C%22responsive_web_edit_tweet_api_enabled%22%3Atrue%2C%22graphql_is_translatable_rweb_tweet_is_translatable_enabled%22%3Atrue%2C%22view_counts_everywhere_api_enabled%22%3Atrue%2C%22longform_notetweets_consumption_enabled%22%3Atrue%2C%22responsive_web_twitter_article_tweet_consumption_enabled%22%3Atrue%2C%22tweet_awards_web_tipping_enabled%22%3Afalse%2C%22responsive_web_grok_show_grok_translated_post%22%3Afalse%2C%22responsive_web_grok_analysis_button_from_backend%22%3Atrue%2C%22creator_subscriptions_quote_tweet_preview_enabled%22%3Afalse%2C%22freedom_of_speech_not_reach_fetch_enabled%22%3Atrue%2C%22standardized_nudges_misinfo%22%3Atrue%2C%22tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled%22%3Atrue%2C%22longform_notetweets_rich_text_read_enabled%22%3Atrue%2C%22longform_notetweets_inline_media_enabled%22%3Atrue%2C%22profile_label_improvements_pcf_label_in_post_enabled%22%3Atrue%2C%22rweb_tipjar_consumption_enabled%22%3Atrue%2C%22responsive_web_graphql_exclude_directive_enabled%22%3Atrue%2C%22verified_phone_label_enabled%22%3Afalse%2C%22responsive_web_grok_image_annotation_enabled%22%3Atrue%2C%22responsive_web_graphql_skip_user_profile_image_extensions_enabled%22%3Afalse%2C%22responsive_web_graphql_timeline_navigation_enabled%22%3Atrue%2C%22responsive_web_enhance_cards_enabled%22%3Afalse%7D&fieldToggles=%7B%22withArticleRichContentState%22%3Atrue%2C%22withArticlePlainText%22%3Afalse%2C%22withGrokAnalyze%22%3Afalse%2C%22withDisallowedReplyControls%22%3Afalse%7D`;

        const headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36",
            "authorization": "Bearer AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA",
            "x-guest-token": "1998662395636429256",
        };

        try {
            const resPage = await axiosInstance.get(resUrl, { headers, timeout: 5000 });
            const jsonData = resPage.data.data.tweetResult.result;

            const videoUrl = jsonData.legacy.extended_entities.media[0].video_info.variants[1].url;
            const photoUrl = jsonData.legacy.entities.media[0].media_url_https;
            let caption = jsonData.legacy.full_text;
            const timestamp = jsonData.edit_control.editable_until_msecs ||
                jsonData.edit_control.edit_control_initial.editable_until_msecs;
            const duration = jsonData.legacy.extended_entities.media[0].video_info.duration_millis;
            const viewCount = jsonData.views.count;
            const likeCount = jsonData.legacy.favorite_count;
            const collectedCount = jsonData.legacy.bookmark_count;
            const commentCount = jsonData.legacy.reply_count;
            const shareCount = '';

            let tags = [];
            if (caption.includes('#')) {
                tags = caption.split('#').slice(1).map(s => s.trim());
            }

            const localTime = new Date(parseInt(timestamp));
            const publishTime = localTime.toISOString().replace('T', ' ').replace(/\..+/, '');

            return {
                video_id: videoId,
                author_name: jsonData.core.user_results.result.legacy.screen_name,
                page_url: url,
                video_url: videoUrl,
                photo_url: photoUrl,
                caption: caption.replace(/\n|\r|\t|\xa0/g, ' ').trim(),
                tags,
                duration: String(duration).slice(0, -3),
                viewCount,
                likeCount,
                collectedCount: parseInt(collectedCount),
                commentCount,
                shareCount,
                publishTime,
                spiderTime: nowTime,
                platform: 'x'
            };
        } catch (e) {
            console.error('Error scraping X:', e.message);
            throw e;
        }
    } else if (url.includes('tiktok.com')) {
        const headers = {
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
        };

        try {
            const response = await axiosInstance.get(url, { headers, timeout: 5000 });
            const $ = cheerio.load(response.data);

            const scriptContent = $('script[id="__UNIVERSAL_DATA_FOR_REHYDRATION__"]').html();
            const jsonData = JSON.parse(scriptContent).__DEFAULT_SCOPE__["webapp.video-detail"].itemInfo.itemStruct;

            const videoId = jsonData.id;
            console.log("TIKTOK的video_id：", videoId);
            const videoUrl = `https://www.tikwm.com/video/media/play/${videoId}.mp4`;
            const photoUrl = jsonData.video.originCover;
            let caption = jsonData.desc;
            const timestamp = jsonData.createTime;
            const duration = jsonData.video.duration;
            const viewCount = jsonData.stats.playCount;
            const likeCount = jsonData.stats.diggCount;
            const collectedCount = jsonData.stats.collectCount;
            const commentCount = jsonData.stats.commentCount;
            const shareCount = jsonData.stats.shareCount;

            const tags = jsonData.challenges?.map(challenge => challenge.title) || [];

            const localTime = new Date(parseInt(timestamp) * 1000);
            const publishTime = localTime.toISOString().replace('T', ' ').replace(/\..+/, '');

            return {
                video_id: videoId,
                author_name: jsonData.author.uniqueId,
                page_url: url,
                video_url: videoUrl,
                photo_url: photoUrl,
                caption: caption.replace(/\n|\r|\t|\xa0/g, ' ').trim(),
                tags,
                duration,
                viewCount,
                likeCount,
                collectedCount: parseInt(collectedCount),
                commentCount,
                shareCount,
                publishTime,
                spiderTime: nowTime,
                platform: 'tiktok'
            };
        } catch (e) {
            console.error('Error scraping TikTok:', e.message);
            throw e;
        }
    } else if (url.includes('youtube.com')) {
        const headers = {
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36",
        };

        try {
            const response = await axiosInstance.get(url, { headers, timeout: 5000 });
            const $ = cheerio.load(response.data);

            let videoInfo;
            const scriptText = $('script').map((i, el) => $(el).html()).get();

            for (const script of scriptText) {
                if (script.includes('ytInitialPlayerResponse')) {
                    const match = script.match(/ytInitialPlayerResponse\s*=\s*({.*?});var (meta|head)/);
                    if (match && match[1]) {
                        videoInfo = match[1];
                        break;
                    }
                }
            }

            if (!videoInfo) {
                throw new Error('Could not find video info in YouTube page');
            }

            const jsonData = JSON.parse(videoInfo);

            const videoId = jsonData.videoDetails.videoId;
            const photoUrl = jsonData.microformat.playerMicroformatRenderer.thumbnail.thumbnails[0].url;
            let caption = jsonData.videoDetails.title;
            const publishTime = jsonData.microformat.playerMicroformatRenderer.publishDate;
            const duration = jsonData.videoDetails.lengthSeconds;
            const viewCount = jsonData.microformat.playerMicroformatRenderer.viewCount;
            const likeCount = jsonData.microformat.playerMicroformatRenderer.likeCount;

            let tags = [];
            if (caption.includes('#')) {
                tags = caption.split('#').slice(1).map(s => s.trim());
            }

            // Get video URL using Node script
            // const videoUrl = execSync(`node yt_video2.js ${videoId}`).toString().trim();

            return {
                video_id: videoId,
                // video_url: videoUrl,
                author_name: jsonData.microformat.playerMicroformatRenderer.ownerChannelName,
                page_url: url,
                photo_url: photoUrl,
                caption: caption.replace(/\n|\r|\t|\xa0/g, ' ').trim(),
                tags,
                duration,
                viewCount,
                likeCount,
                publishTime,
                spiderTime: nowTime,
                platform: 'youtube'
            };
        } catch (e) {
            console.error('Error scraping YouTube:', e.message);
            throw e;
        }
    } else {
        throw new Error('Unsupported platform');
    }
}

async function main(text) {
    try {
        const url = await restoreUrl(text);
        console.log(url);
        const item = await urlSpider(url);

        item.caption = removeEmojis(item.caption);
        // console.log(item);
        return item;
    } catch (e) {
        console.error('Error in main:', e.message);
        throw e;
    }
}

// Example usage
// main('https://www.tiktok.com/@ellaonwheels_0/video/7483860337750641966')
// main('https://x.com/yua_mikami/status/1912020674207686800?s=46')
// main('https://www.youtube.com/watch?v=oDV8OTiHV2g')
// main('https://youtu.be/9Z_dWzmR_CI?si=wiQJuoda10UqA6cl')
//     .then(item => console.log('Final result:', item))
//     .catch(e => console.error('Error:', e));
export default main;
// module.exports = { main };