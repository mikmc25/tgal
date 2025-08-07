// Remove this line: import fetch from 'node-fetch';
import * as cheerio from 'cheerio';

// Helper function to extract info hash from magnet link
function extractInfoHash(magnetLink) {
    if (!magnetLink) return null;
    const match = magnetLink.match(/btih:([a-zA-Z0-9]+)/i);
    return match ? match[1].toLowerCase() : null;
}

// Extract quality from title
function extractQuality(title) {
    if (!title) return '';
    const qualityPatterns = [
        '2160p', '1080p', '720p', 
        '4k', 'uhd', 'webrip', 
        'brrip', 'hdtv', 'x265', 'h264'
    ];
    const regex = new RegExp(`\\b(${qualityPatterns.join('|')})\\b`, 'i');
    const match = title.match(regex);
    return match ? match[1].toLowerCase() : '';
}

// Convert size to bytes
function parseSizeToBytes(size) {
    if (!size) return 0;
    const match = size.match(/([\d.]+)\s*(MB|GB|TB)/i);
    if (!match) return 0;
    
    const value = parseFloat(match[1]);
    const unit = match[2].toUpperCase();
    
    const units = {
        'TB': 1024 ** 4,
        'GB': 1024 ** 3,
        'MB': 1024 ** 2
    };
    
    return value * (units[unit] || 0);
}

// Extract magnet link and size from detail page
async function extractMagnetLink(url) {
    try {
        const proxyUrl = `https://cloudproxy2.h-y.workers.dev/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36',
                'Referer': 'https://torrentgalaxy.one/',
            },
            signal: AbortSignal.timeout(10000)
        });
        
        if (!response.ok) return { magnetLink: null, sizeText: '' };
        
        const html = await response.text();
        const $ = cheerio.load(html);

        // Extract magnet link
        const magnetLink = $('a[href^="magnet:?xt=urn:btih:"]').attr('href');
        
        // Extract size
        const sizeElement = $('div.tpcell:contains("Size:")').first();
        const sizeText = sizeElement.text().replace('Size:', '').trim();
        
        return { magnetLink, sizeText };
    } catch (err) {
        return { magnetLink: null, sizeText: '' };
    }
}

// Fetch RSS Feeds
async function fetchRSSFeeds(searchQuery, type) {
    const encodedQuery = encodeURIComponent(searchQuery);
    const category = type === 'series' ? 'TV' : 'Movies';
    const searchUrl = `https://torrentgalaxy.one/get-posts/keywords:${encodedQuery}:category:${category}:category:Other/`;
    const proxyUrl = `https://cloudproxy2.h-y.workers.dev/?url=${encodeURIComponent(searchUrl)}`;

    try {
        const response = await fetch(proxyUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36',
                'Referer': 'https://torrentgalaxy.one/',
            },
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) return [];

        const html = await response.text();
        const $ = cheerio.load(html);
        const torrents = [];

        $('a.txlight[title]').each((_, el) => {
            const title = $(el).attr('title')?.trim();
            const detailPageUrl = $(el).attr('href');
            const sizeText = $(el).closest('tr').find('span.badge.badge-secondary.txlight').text().trim();
            const sizeInBytes = parseSizeToBytes(sizeText);

            if (!title || !detailPageUrl) return;

            torrents.push({
                title,
                quality: extractQuality(title),
                size: sizeText || 'Unknown',
                mainFileSize: sizeInBytes,
                torrentPageUrl: `https://torrentgalaxy.one${detailPageUrl}`,
            });
        });

        const completedTorrents = await Promise.all(
            torrents.map(async (torrent) => {
                const { magnetLink, sizeText } = await extractMagnetLink(torrent.torrentPageUrl);
                if (magnetLink) {
                    const finalSizeText = sizeText || torrent.size;
                    const infoHash = extractInfoHash(magnetLink);
                    return {
                        websiteTitle: torrent.title,
                        quality: torrent.quality,
                        size: finalSizeText,
                        magnetLink,
                        infoHash,
                        mainFileSize: parseSizeToBytes(finalSizeText),
                        categories: [category],
                    };
                }
                return null;
            })
        );

        const validTorrents = completedTorrents.filter(Boolean);

        // Sorting by quality and size
        validTorrents.sort((a, b) => {
            const qualityOrder = { 
                '2160p': 4, '4k': 4, 'uhd': 4,
                '1080p': 3, 
                '720p': 2 
            };
            const aQualityScore = qualityOrder[a.quality] || 1;
            const bQualityScore = qualityOrder[b.quality] || 1;
            
            return bQualityScore - aQualityScore || b.mainFileSize - a.mainFileSize;
        });

        return validTorrents;
    } catch (error) {
        return [];
    }
}

export { fetchRSSFeeds };