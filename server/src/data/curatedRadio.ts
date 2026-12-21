import type { RadioStation } from '../routes/radio.js';

export const CURATED_GLOBAL_STATIONS: Record<string, RadioStation[]> = {
  "FR": [
    {
      "stationuuid": "curated-fr-f760fce4-6d26-4203-9eb6-cf25e8799716",
      "name": "France Inter",
      "url": "https://icecast.radiofrance.fr/franceinter-hifi.aac",
      "homepage": "https://www.radiofrance.fr/franceinter",
      "favicon": "https://upload.wikimedia.org/wikipedia/commons/a/a0/France_Inter_logo_2021.svg",
      "tags": [
        "news talk"
      ],
      "country": "France",
      "countrycode": "FR",
      "state": "",
      "codec": "AAC",
      "bitrate": 192,
      "votes": 5484
    },
    {
      "stationuuid": "curated-fr-7b6aca3d-dfa3-47dd-9f57-820b04c3f339",
      "name": "FIP",
      "url": "https://stream.radiofrance.fr/fip/fip.m3u8",
      "homepage": "https://www.radiofrance.fr/fip",
      "favicon": "https://upload.wikimedia.org/wikipedia/fr/thumb/d/d5/FIP_logo_2005.svg/1024px-FIP_logo_2005.svg.png",
      "tags": [
        "hls",
        "m3u8",
        "musique",
        "public radio"
      ],
      "country": "France",
      "countrycode": "FR",
      "state": "",
      "codec": "HLS AAC",
      "bitrate": 107,
      "votes": 5350
    },
    {
      "stationuuid": "curated-fr-5b9ceedf-eb85-11e9-a96c-52543be04c81",
      "name": "FIP Jazz",
      "url": "http://icecast.radiofrance.fr/fipjazz-hifi.aac",
      "homepage": "https://www.fip.fr/jazz/webradio",
      "favicon": "https://www.fip.fr/dist/favicons/logo-120.png",
      "tags": [
        "aac",
        "jazz",
        "public radio",
        "radio france"
      ],
      "country": "France",
      "countrycode": "FR",
      "state": "",
      "codec": "AAC",
      "bitrate": 192,
      "votes": 16361
    },
    {
      "stationuuid": "curated-fr-31074f8a-e6f4-11e9-a96c-52543be04c81",
      "name": "France Info",
      "url": "http://icecast.radiofrance.fr/franceinfo-hifi.aac",
      "homepage": "https://www.franceinfo.fr/",
      "favicon": "https://www.francetvinfo.fr/assets/common/images/pwa/ios/120-0cfbd6d4.png",
      "tags": [
        "aac",
        "information",
        "public radio",
        "radio france"
      ],
      "country": "France",
      "countrycode": "FR",
      "state": "",
      "codec": "AAC",
      "bitrate": 192,
      "votes": 68610
    },
    {
      "stationuuid": "curated-fr-ab6a33e5-e8b5-4cf4-bfb7-ec0ae779cb7c",
      "name": "France Info",
      "url": "https://stream.radiofrance.fr/franceinfo/franceinfo_hifi.m3u8",
      "homepage": "https://www.radiofrance.fr/franceinfo",
      "favicon": "https://www.francetvinfo.fr/assets/common/images/pwa/ios/120-0cfbd6d4.png",
      "tags": [
        "hls",
        "information",
        "m3u8",
        "news"
      ],
      "country": "France",
      "countrycode": "FR",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 6780
    },
    {
      "stationuuid": "curated-fr-6a1440b2-e6f0-11e9-a96c-52543be04c81",
      "name": "France Culture",
      "url": "http://icecast.radiofrance.fr/franceculture-hifi.aac",
      "homepage": "https://www.radiofrance.fr/franceculture",
      "favicon": "https://www.radiofrance.fr/external/favicons/franceculture/favicon.png",
      "tags": [
        "aac",
        "culture",
        "public radio",
        "radio france"
      ],
      "country": "France",
      "countrycode": "FR",
      "state": "",
      "codec": "AAC",
      "bitrate": 192,
      "votes": 61826
    }
  ],
  "JP": [
    {
      "stationuuid": "curated-jp-a6d3e86c-0d17-4dd5-a587-5b30f31fd837",
      "name": "NHK WORLD RADIO",
      "url": "https://nhkworld-radio.nhkworld.jp/hls/live/nhkworld-radio-media2/index.m3u8",
      "homepage": "https://www3.nhk.or.jp/nhkworld/",
      "favicon": "https://www3.nhk.or.jp/nhkworld/common/assets/parts/images/logo_world.svg",
      "tags": [
        "international",
        "news"
      ],
      "country": "Japan",
      "countrycode": "JP",
      "state": "Tokyo",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5154
    },
    {
      "stationuuid": "curated-jp-9f66a5b4-66c0-4389-88f3-f8285ad4239a",
      "name": "Shonan Beach FM 78.9",
      "url": "http://shonanbeachfm.out.airtime.pro:8000/shonanbeachfm_a",
      "homepage": "https://www.beachfm.co.jp/",
      "favicon": "https://www.beachfm.co.jp/favicon.ico",
      "tags": [
        "classic jazz",
        "hawaiian music",
        "pop",
        "smooth jazz"
      ],
      "country": "Japan",
      "countrycode": "JP",
      "state": "Kanagawa",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 6783
    },
    {
      "stationuuid": "curated-jp-1909f412-f4d4-4edd-9ea2-50a288183ba0",
      "name": "Ottava",
      "url": "http://ottava2.out.airtime.pro:8000/ottava2_a",
      "homepage": "https://ottava.jp/",
      "favicon": "https://ottava.jp/img/common/touch_icon.png",
      "tags": [
        "classical"
      ],
      "country": "Japan",
      "countrycode": "JP",
      "state": "Tokyo",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 5958
    }
  ],
  "US": [
    {
      "stationuuid": "curated-us-7ba4c184-fc2b-11e9-bbf2-52543be04c81",
      "name": "NPR 24 Hour Program Stream",
      "url": "http://npr-ice.streamguys1.com/live.mp3",
      "homepage": "https://www.npr.org/2016/04/05/472557877/npr-program-stream",
      "favicon": "https://static-assets.npr.org/static/images/favicon/favicon-96x96.png",
      "tags": [
        "news",
        "news talk",
        "political talk",
        "politics"
      ],
      "country": "The United States Of America",
      "countrycode": "US",
      "state": "",
      "codec": "MP3",
      "bitrate": 96,
      "votes": 36260
    },
    {
      "stationuuid": "curated-us-42c0308b-908d-4243-92e5-05d658ecb781",
      "name": "KEXP",
      "url": "https://kexp.streamguys1.com/kexp160.aac?listenerid=f4bcb5c771d830fbdd4195088a946ea6&awparams=companionAds%3Atrue",
      "homepage": "https://www.kexp.org/",
      "favicon": "https://www.kexp.org/static/assets/img/logo-header.svg",
      "tags": [
        "afrobeats",
        "alternative",
        "alternative rock",
        "ambient"
      ],
      "country": "The United States Of America",
      "countrycode": "US",
      "state": "Washington",
      "codec": "AAC",
      "bitrate": 162,
      "votes": 5086
    },
    {
      "stationuuid": "curated-us-f34ae431-42cd-4ef1-8a24-f4eca8a70cc1",
      "name": "WNYC 93.9 FM",
      "url": "http://fm939.wnyc.org/wnycfm.aac",
      "homepage": "https://www.wnyc.org/",
      "favicon": "https://media.wnyc.org/i/300/300/c/80/1/wnyc_square_logo.png",
      "tags": [
        "news"
      ],
      "country": "The United States Of America",
      "countrycode": "US",
      "state": "New York",
      "codec": "AAC+",
      "bitrate": 31,
      "votes": 6396
    },
    {
      "stationuuid": "curated-us-2e6fabb2-9a10-4b2a-91ae-25a7d535e247",
      "name": "102.7 KIIS FM Los Angeles",
      "url": "http://stream.revma.ihrhls.com/zc185",
      "homepage": "https://kiisfm.iheart.com/",
      "favicon": "https://i.iheart.com/v3/re/assets.brands/61d4a04fc786e58c38995162?ops=gravity(%22center%22),contain(360,360)&quality=80",
      "tags": [
        "hits",
        "hot adult contemporary",
        "pop",
        "top 40"
      ],
      "country": "The United States Of America",
      "countrycode": "US",
      "state": "California",
      "codec": "AAC",
      "bitrate": 0,
      "votes": 6588
    }
  ],
  "GB": [
    {
      "stationuuid": "curated-gb-f30d2b8b-7206-48ae-a83d-d0145ae18468",
      "name": "BBC Radio 1",
      "url": "http://a.files.bbci.co.uk/ms6/live/3441A116-B12E-4D2F-ACA8-C1984642FA4B/audio/simulcast/hls/nonuk/pc_hd_abr_v2/ak/bbc_radio_one.m3u8",
      "homepage": "http://www.bbc.co.uk/radio1",
      "favicon": "https://cdn-radiotime-logos.tunein.com/s24939q.png",
      "tags": [
        "dance",
        "pop",
        "top 40"
      ],
      "country": "The United Kingdom Of Great Britain And Northern Ireland",
      "countrycode": "GB",
      "state": "",
      "codec": "HLS AAC+",
      "bitrate": 101,
      "votes": 5029
    },
    {
      "stationuuid": "curated-gb-3606ef8c-cd58-4440-8c47-dbf1e0cacdac",
      "name": "BBC Radio 2 (128k)",
      "url": "http://as-hls-ww-live.akamaized.net/pool_74208725/live/ww/bbc_radio_two/bbc_radio_two.isml/bbc_radio_two-audio%3d128000.norewind.m3u8",
      "homepage": "https://www.bbc.co.uk/radio2",
      "favicon": "https://cdn-radiotime-logos.tunein.com/s24940q.png",
      "tags": [
        "adult contemporary"
      ],
      "country": "The United Kingdom Of Great Britain And Northern Ireland",
      "countrycode": "GB",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 9177
    },
    {
      "stationuuid": "curated-gb-19621204-3051-48ea-ba58-1de4e02d034f",
      "name": "BBC Radio 4",
      "url": "http://as-hls-ww-live.akamaized.net/pool_55057080/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm-audio=320000.norewind.m3u8",
      "homepage": "https://www.bbc.co.uk/sounds/play/live:bbc_radio_fourfm",
      "favicon": "https://sounds.files.bbci.co.uk/3.7.0/networks/bbc_radio_four/colour_default.svg",
      "tags": [
        "comedy",
        "drama",
        "news",
        "talk"
      ],
      "country": "The United Kingdom Of Great Britain And Northern Ireland",
      "countrycode": "GB",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 6232
    },
    {
      "stationuuid": "curated-gb-598c4d0e-6b06-43fb-bff4-717c591213a9",
      "name": "BBC World Service",
      "url": "https://stream.live.vc.bbcmedia.co.uk/bbc_world_service",
      "homepage": "https://www.bbc.co.uk/sounds/play/live:bbc_world_service",
      "favicon": "https://rmp.files.bbci.co.uk/rmp-shared-assets/1.4.0/img/network-logos/national/bbc_world_service_colour.svg",
      "tags": [
        "bbc"
      ],
      "country": "The United Kingdom Of Great Britain And Northern Ireland",
      "countrycode": "GB",
      "state": "",
      "codec": "MP3",
      "bitrate": 56,
      "votes": 23260
    },
    {
      "stationuuid": "curated-gb-96200095-0601-11e8-ae97-52543be04c81",
      "name": "Capital FM London",
      "url": "http://media-ice.musicradio.com/CapitalMP3",
      "homepage": "http://www.capitalfm.com/london/",
      "favicon": "http://assets6.capitalfm.com/2016/11/capital-3d-network-logo-large-canvas-1458228638-herowidev4-0.jpg",
      "tags": [
        "pop"
      ],
      "country": "The United Kingdom Of Great Britain And Northern Ireland",
      "countrycode": "GB",
      "state": "England",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 46375
    },
    {
      "stationuuid": "curated-gb-bd1c441c-132a-4d48-a3f3-bdb386f4b09a",
      "name": "Classic FM HD",
      "url": "https://ice-sov.musicradio.com/ClassicFMHD?hdauth=:2000000000:a290d4b39a16153061d4c743008b9fe8d424a7e5ec6469d40acf51fdcd336e80",
      "homepage": "https://www.classicfm.com/",
      "favicon": "https://is1-ssl.mzstatic.com/image/thumb/Purple116/v4/bd/a7/bf/bda7bf4f-16e9-6b60-0d87-a39d432b505e/AppIcon-1x_U007emarketing-0-7-0-85-220.png/492x0w.webp",
      "tags": [
        "classical"
      ],
      "country": "The United Kingdom Of Great Britain And Northern Ireland",
      "countrycode": "GB",
      "state": "",
      "codec": "AAC",
      "bitrate": 192,
      "votes": 5908
    }
  ],
  "DE": [
    {
      "stationuuid": "curated-de-1c3e8be2-5b14-4933-bad3-87cbc227cba4",
      "name": "Deutschlandfunk | DLF | MP3 128k",
      "url": "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3?aggregator=web",
      "homepage": "https://www.deutschlandfunk.de/",
      "favicon": "https://www.deutschlandfunk.de/static/img/deutschlandfunk/icons/apple-touch-icon-128x128.png",
      "tags": [
        "culture",
        "information",
        "news",
        "public service"
      ],
      "country": "Germany",
      "countrycode": "DE",
      "state": "Berlin",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 17833
    },
    {
      "stationuuid": "curated-de-b2cbd1fd-275d-432a-8b20-37dcb3572315",
      "name": "1LIVE",
      "url": "https://wdr-1live-live.icecastssl.wdr.de/wdr/1live/live/mp3/128/stream.mp3",
      "homepage": "https://einslive.de/",
      "favicon": "https://www1.wdr.de/radio/1live/resources/img/favicon/apple-touch-icon.png",
      "tags": [
        "ard",
        "pop",
        "public radio",
        "rock"
      ],
      "country": "Germany",
      "countrycode": "DE",
      "state": "Nordrhein-Westfalen",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 5685
    },
    {
      "stationuuid": "curated-de-0de82079-04e7-407b-b616-e0726eba5244",
      "name": "Bayern 3",
      "url": "https://dispatcher.rndfnk.com/br/br3/live/mp3/mid",
      "homepage": "https://www.bayern3.de/",
      "favicon": "https://api.ardmediathek.de/image-service/images/urn:ard:image:52fd25fc45de7c6a?w=512",
      "tags": [
        "pop"
      ],
      "country": "Germany",
      "countrycode": "DE",
      "state": "Bayern",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 11067
    },
    {
      "stationuuid": "curated-de-240d28b9-7858-48d2-a816-9cf8e1875fe8",
      "name": "SWR3",
      "url": "https://liveradio.swr.de/sw282p3/swr3/play.mp3",
      "homepage": "https://swr3.de/",
      "favicon": "https://swr3.de/assets/swr3/icons/apple-touch-icon.png",
      "tags": [
        "news",
        "pop",
        "rock"
      ],
      "country": "Germany",
      "countrycode": "DE",
      "state": "Baden-Württemberg",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 25949
    },
    {
      "stationuuid": "curated-de-961591c6-0601-11e8-ae97-52543be04c81",
      "name": "FluxFM",
      "url": "http://streams.fluxfm.de/live/mp3-320/audio/",
      "homepage": "https://www.fluxfm.de/",
      "favicon": "https://www.fluxfm.de/assets/favicons/apple-icon-120x120.png",
      "tags": [
        "alternative",
        "indie",
        "rock"
      ],
      "country": "Germany",
      "countrycode": "DE",
      "state": "Berlin",
      "codec": "MP3",
      "bitrate": 0,
      "votes": 9759
    },
    {
      "stationuuid": "curated-de-960553a5-0601-11e8-ae97-52543be04c81",
      "name": "Radio Eins",
      "url": "http://d121.rndfnk.com/ard/rbb/radioeins/live/mp3/128/stream.mp3?cid=01FC1WH12KJ93TCQPDSE2E5PZ9&sid=3NWVGkTOu405J8vgzZR0nsCtpdq&token=SrVGCs2pXhk1ajJhNOXr4zgdrCLjeibabkTiiNTXdpc&tvf=HClHMYOX8RhkMTIxLnJuZGZuay5jb20",
      "homepage": "http://www.radioeins.de/",
      "favicon": "http://www.radioeins.de/content/dam/rbb/rbb/logos/touch/rad-128.png",
      "tags": [
        "adult contemporary",
        "alternative",
        "ard",
        "information"
      ],
      "country": "Germany",
      "countrycode": "DE",
      "state": "Berlin",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 18036
    }
  ],
  "IT": [
    {
      "stationuuid": "curated-it-b52b1a1d-17f4-4be0-ba8c-3160d8ea652c",
      "name": "Rai Radio 2",
      "url": "http://icecdn-19d24861e90342cc8decb03c24c8a419.msvdn.net/icecastRelay/S35942484/yp5F67151K92/icecast",
      "homepage": "https://www.raiplaysound.it/radio2",
      "favicon": "https://i.imgur.com/gWbnr2R.jpg",
      "tags": [
        "news",
        "talk",
        "variety"
      ],
      "country": "Italy",
      "countrycode": "IT",
      "state": "",
      "codec": "MP3",
      "bitrate": 256,
      "votes": 5386
    },
    {
      "stationuuid": "curated-it-96185693-0601-11e8-ae97-52543be04c81",
      "name": "Rai Radio 1",
      "url": "http://icestreaming.rai.it/1.mp3",
      "homepage": "http://www.radio1.rai.it/",
      "favicon": "https://www.rai.it/cropgd/560x292/dl/img/2019/01/07/1280x720_1546854278675_conferenza%20radio1.jpg",
      "tags": [
        "news",
        "public radio",
        "rai"
      ],
      "country": "Italy",
      "countrycode": "IT",
      "state": "Lazio",
      "codec": "MP3",
      "bitrate": 256,
      "votes": 48613
    },
    {
      "stationuuid": "curated-it-986c5985-41d7-11ea-a95e-52543be04c81",
      "name": "Radio 24 il sole 24 ore",
      "url": "http://shoutcast2.radio24.it:8000/;",
      "homepage": "https://www.radio24.ilsole24ore.com/",
      "favicon": "https://www.radio24.ilsole24ore.com/whitelabel/group-2420101401040528/img/apple-touch-icon.png",
      "tags": [
        "news talk"
      ],
      "country": "Italy",
      "countrycode": "IT",
      "state": "",
      "codec": "MP3",
      "bitrate": 64,
      "votes": 42183
    },
    {
      "stationuuid": "curated-it-6623c04a-8c8d-4ef7-aa6a-d14361fbb0be",
      "name": "Virgin Radio Italy",
      "url": "https://icy.unitedradio.it/Virgin.mp3",
      "homepage": "https://www.virginradio.it/web-radio/virgin-radio-on-air/",
      "favicon": "https://www.virginradio.it/wp-content/themes/virgin-radio-theme/public/images/VRG-symbol-footer.066739.png",
      "tags": [
        "alternative rock",
        "classic rock",
        "indie rock",
        "pop rock"
      ],
      "country": "Italy",
      "countrycode": "IT",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 5331
    }
  ],
  "AU": [
    {
      "stationuuid": "curated-au-06faec0e-52eb-11e8-a4d1-52543be04c81",
      "name": "Triple J",
      "url": "http://abc.streamguys1.com/live/triplejnsw/icecast.audio",
      "homepage": "http://www.abc.net.au/triplej/",
      "favicon": "http://www.abc.net.au/core-assets/triplej/favicon-32x32.png",
      "tags": [],
      "country": "Australia",
      "countrycode": "AU",
      "state": "",
      "codec": "AAC+",
      "bitrate": 56,
      "votes": 5939
    },
    {
      "stationuuid": "curated-au-20a4b05b-aca0-43f9-82ca-32787f0efd8a",
      "name": "ABC NewsRadio",
      "url": "https://streaming.abc-cdn.net.au/audio/hls/newsradio.m3u8?source=web",
      "homepage": "https://www.abc.net.au/listen/news",
      "favicon": "https://live-production.wcms.abc-cdn.net.au/21b0d1767efbf09b96ab726650be17f3",
      "tags": [
        "national news",
        "national radio",
        "news",
        "public radio"
      ],
      "country": "Australia",
      "countrycode": "AU",
      "state": "New South Wales",
      "codec": "HLS AAC",
      "bitrate": 115,
      "votes": 5063
    },
    {
      "stationuuid": "curated-au-5ca4267a-2783-4b77-b521-a4936f00191e",
      "name": "ABC Classic 2 HLS",
      "url": "https://mediaserviceslive.akamaized.net/hls/live/2038317/classic2/index.m3u8",
      "homepage": "https://www.abc.net.au/classic",
      "favicon": "https://www.radio.de/images/broadcasts/ff/c4/36275/c175.png",
      "tags": [
        "abc",
        "classical",
        "public radio"
      ],
      "country": "Australia",
      "countrycode": "AU",
      "state": "",
      "codec": "HLS AAC",
      "bitrate": 252,
      "votes": 5192
    },
    {
      "stationuuid": "curated-au-53d5a75f-94d7-492f-99d1-a64b1ca88b25",
      "name": "ABC Double J (NSW)",
      "url": "https://streaming.abc-cdn.net.au/audio/hls/doublejnsw.m3u8?source=web",
      "homepage": "https://www.abc.net.au/listen/doublej/",
      "favicon": "https://live-production.wcms.abc-cdn.net.au/fe840de7a554fe27949bd9f6ee74c67d",
      "tags": [
        "adult album alternative",
        "alternative",
        "eclectic",
        "indie"
      ],
      "country": "Australia",
      "countrycode": "AU",
      "state": "New South Wales",
      "codec": "HLS AAC",
      "bitrate": 252,
      "votes": 5022
    }
  ],
  "BR": [
    {
      "stationuuid": "curated-br-963fa65f-0601-11e8-ae97-52543be04c81",
      "name": "Antena 1 São Paulo, SP (ZYD823 94,7 MHz FM) [aac]",
      "url": "http://antena1.newradio.it/stream?ext=.mp3",
      "homepage": "http://antena1.com.br/",
      "favicon": "",
      "tags": [
        "adult contemporary",
        "jazz",
        "pop",
        "smooth jazz"
      ],
      "country": "Brazil",
      "countrycode": "BR",
      "state": "São Paulo",
      "codec": "AAC+",
      "bitrate": 96,
      "votes": 38816
    }
  ],
  "CA": [
    {
      "stationuuid": "curated-ca-4bb85759-d22b-433b-b256-29ad8a6e9ecd",
      "name": "CBC Radio One - Toronto, ON (MP3 stream)",
      "url": "https://26183.live.streamtheworld.com/CBLAFM_CBC_SC",
      "homepage": "https://www.cbc.ca/news/canada/toronto",
      "favicon": "https://subscriptions.cbc.ca/newsletter_static/images/1581432928232-cbc-toronto.png",
      "tags": [
        "features",
        "news",
        "public radio"
      ],
      "country": "Canada",
      "countrycode": "CA",
      "state": "Ontario",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 5178
    },
    {
      "stationuuid": "curated-ca-80e56153-1af2-43eb-8352-424524f804ed",
      "name": "Indie88",
      "url": "https://localradio.streamb.live/SB00348",
      "homepage": "https://indie88.com/",
      "favicon": "",
      "tags": [],
      "country": "Canada",
      "countrycode": "CA",
      "state": "Ontario",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 6144
    },
    {
      "stationuuid": "curated-ca-960dd1cb-0601-11e8-ae97-52543be04c81",
      "name": "CHBM \"Boom 97.3\" Toronto, ON",
      "url": "http://newcap.leanstream.co/CHBMFM",
      "homepage": "http://www.boom973.com/",
      "favicon": "",
      "tags": [
        "70s",
        "80s",
        "90s",
        "classic hits"
      ],
      "country": "Canada",
      "countrycode": "CA",
      "state": "Ontario",
      "codec": "AAC",
      "bitrate": 139,
      "votes": 5960
    }
  ],
  "ES": [
    {
      "stationuuid": "curated-es-4a629927-b026-4cea-a093-4cf44ec69af5",
      "name": "RNE Radio Nacional",
      "url": "https://rtvelivestream.rtve.es/rtvesec/rne/rne_r1_main.m3u8",
      "homepage": "https://www.rtve.es/play/radio/rne/",
      "favicon": "https://www.rtve.es/favicon.ico",
      "tags": [
        "actualidad",
        "cultura",
        "deportes",
        "entretenimiento"
      ],
      "country": "Spain",
      "countrycode": "ES",
      "state": "Madrid",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5119
    },
    {
      "stationuuid": "curated-es-961a414c-0601-11e8-ae97-52543be04c81",
      "name": "Cadena SER Radio MADRID",
      "url": "http://server7.20comunicacion.com:8040/",
      "homepage": "http://www.radiomenorca.com/ca",
      "favicon": "https://cadenaser00.epimg.net/favicon.png",
      "tags": [
        "cultural",
        "local",
        "news",
        "talk"
      ],
      "country": "Spain",
      "countrycode": "ES",
      "state": "Illes Balears [Islas Baleares]",
      "codec": "MP3",
      "bitrate": 64,
      "votes": 14720
    },
    {
      "stationuuid": "curated-es-de39fc19-0636-4d05-acbb-2aba2c0d1f7a",
      "name": "LOS40 Classic",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_CLASSIC.mp3",
      "homepage": "https://play.los40.com/emisora/los40_classic/",
      "favicon": "https://los40es00.epimg.net/estaticos/recursosgraficos/v1/img/app/los40_192.png",
      "tags": [
        "pop rock"
      ],
      "country": "Spain",
      "countrycode": "ES",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 14169
    },
    {
      "stationuuid": "curated-es-d8b6ba19-f431-471e-9598-94f42af0d3ac",
      "name": "RNE Radio 3",
      "url": "https://rtvelivestream.rtve.es/rtvesec/rne/rne_r3_main.m3u8",
      "homepage": "https://www.rtve.es/play/radio/radio-3/",
      "favicon": "https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://www.rtve.es/play/radio/radio-3/&size=16",
      "tags": [
        "indie",
        "indie pop",
        "indie rock",
        "jazz"
      ],
      "country": "Spain",
      "countrycode": "ES",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 6010
    },
    {
      "stationuuid": "curated-es-e46649e5-adff-42fb-b991-74d3de402576",
      "name": "ROCK FM",
      "url": "https://rockfm-cope-rrcast.flumotion.com/cope/rockfm-low.mp3",
      "homepage": "https://www.rockfm.fm/",
      "favicon": "https://www.rockfm.fm/estaticos/apple-touch-icon-192x192.png",
      "tags": [],
      "country": "Spain",
      "countrycode": "ES",
      "state": "",
      "codec": "MP3",
      "bitrate": 96,
      "votes": 5275
    },
    {
      "stationuuid": "curated-es-00526b4f-47a3-432d-baca-f914c1273f0b",
      "name": "Cope Madrid FM",
      "url": "https://net1-cope-rrcast.flumotion.com/cope/net1-low.mp3",
      "homepage": "https://cope.es/",
      "favicon": "https://static.mytuner.mobi/media/tvos_radios/871/cope-madrid.51d780e3.png",
      "tags": [],
      "country": "Spain",
      "countrycode": "ES",
      "state": "",
      "codec": "MP3",
      "bitrate": 64,
      "votes": 6444
    }
  ],
  "SG": [
    {
      "stationuuid": "curated-sg-7c4653df-6d49-466f-896f-db2de5a19608",
      "name": "CNA938",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/938NOW_PREM.aac",
      "homepage": "https://www.melisten.sg/radio/cna938",
      "favicon": "https://www16.mediacorp.sg/melisten/radiostation-logos/cna-938.png",
      "tags": [
        "melisten"
      ],
      "country": "Singapore",
      "countrycode": "SG",
      "state": "",
      "codec": "AAC+",
      "bitrate": 64,
      "votes": 5093
    },
    {
      "stationuuid": "curated-sg-b81bb1bf-879e-4e04-83f2-b04d824c378b",
      "name": "GOLD 905",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/GOLD905_PREM.aac",
      "homepage": "https://www.melisten.sg/radio/gold-905",
      "favicon": "https://www16.mediacorp.sg/melisten/radiostation-logos/gold-905.png",
      "tags": [
        "melisten"
      ],
      "country": "Singapore",
      "countrycode": "SG",
      "state": "",
      "codec": "AAC+",
      "bitrate": 64,
      "votes": 5189
    },
    {
      "stationuuid": "curated-sg-aba522d0-e676-4098-b051-87e1db850716",
      "name": "CLASS 95",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/CLASS95_PREM.aac",
      "homepage": "https://www.melisten.sg/radio/class-95",
      "favicon": "https://www16.mediacorp.sg/melisten/radiostation-logos/class-95.png",
      "tags": [
        "melisten"
      ],
      "country": "Singapore",
      "countrycode": "SG",
      "state": "",
      "codec": "AAC+",
      "bitrate": 64,
      "votes": 5246
    },
    {
      "stationuuid": "curated-sg-82102b0e-68e9-411e-87b8-7cae36046096",
      "name": "987FM",
      "url": "https://22393.live.streamtheworld.com/987FM_PREM.aac",
      "homepage": "https://www.melisten.sg/radio/987",
      "favicon": "https://www.melisten.sg/static/apple-icon-120x120.png",
      "tags": [
        "music",
        "news"
      ],
      "country": "Singapore",
      "countrycode": "SG",
      "state": "",
      "codec": "AAC+",
      "bitrate": 64,
      "votes": 5845
    },
    {
      "stationuuid": "curated-sg-2e484061-ac27-4fec-92ed-d5924a77c17e",
      "name": "Symphony 924",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/SYMPHONY924_PREM.aac",
      "homepage": "https://www.melisten.sg/radio/symphony-924",
      "favicon": "https://www16.mediacorp.sg/melisten/radiostation-logos/symphony-924.png",
      "tags": [
        "melisten"
      ],
      "country": "Singapore",
      "countrycode": "SG",
      "state": "",
      "codec": "AAC+",
      "bitrate": 64,
      "votes": 5094
    },
    {
      "stationuuid": "curated-sg-31710261-0b76-11e9-a80b-52543be04c81",
      "name": "YES 933 Radio",
      "url": "http://playerservices.streamtheworld.com/api/livestream-redirect/YES933AAC.aac",
      "homepage": "http://www.meradio.sg/radio/yes-933",
      "favicon": "http://www.meradio.sg/static/apple-icon-120x120.png",
      "tags": [],
      "country": "Singapore",
      "countrycode": "SG",
      "state": "",
      "codec": "AAC+",
      "bitrate": 48,
      "votes": 8979
    }
  ],
  "KR": [
    {
      "stationuuid": "curated-kr-c038a859-7be1-11e9-aa30-52543be04c81",
      "name": "KBS Classic FM",
      "url": "https://1fm.gscdn.kbs.co.kr/1fm_192_2.m3u8?Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly8xZm0uZ3NjZG4ua2JzLmNvLmtyLyoiLCJDb25kaXRpb24iOnsiRGF0ZUxlc3NUaGFuIjp7IkFXUzpFcG9jaFRpbWUiOjE3OTc1MjA3Mjl9fX1dfQ__&Key-Pair-Id=APKAICDSGT3Y7IXGJ3TA&Signature=dAM4wP5mYtPf7DW8BZ39a~QLeEF8oTt8mMYPEz~SEZIrWYbSpWm1n78iFJzviddQwMM4gR3iJ5CrGAqkT6jhudY~T1uT2tw1~t1GfgcfiQtkYpkYBmyHlV0KIQ4QBJV-fmsrYZakavjzyYR4rgjXoYy0ub6U9YbBa2U6GFHTUhrwEnOiozavv1RRVyoTdoyXsAeZi8U1jvNOBeFeF2F9yBIKvP557-iD0FoJiPR7O2D6I1Cu7KUc6ohQ5S9o9Cx~qeZXWAfFQasGfEPeAb6Fe8TQk60cIqgRYtttYNsPxSbT1mf3akZAGqYalWqsQlKVi61o~MnvOWLHuBO8L500Ug__",
      "homepage": "http://www.kbs.co.kr/",
      "favicon": "http://www.kbs.co.kr//resources/images/favorite/favorite.png",
      "tags": [
        "classical"
      ],
      "country": "The Republic Of Korea",
      "countrycode": "KR",
      "state": "Seoul-teukbyeolsi",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 7363
    },
    {
      "stationuuid": "curated-kr-e89958f1-bc76-44fe-b681-841b5ec4ceae",
      "name": "TBS eFM 101.3",
      "url": "https://cdnefm.tbs.seoul.kr/tbs/_definst_/tbs_efm_web_360.smil/chunklist.m3u8",
      "homepage": "https://tbs.seoul.kr/eFm/index.do",
      "favicon": "https://zuiai.tv/zb_users/upload/2026/3/2026030564925917_mini.jpg",
      "tags": [
        "full service"
      ],
      "country": "The Republic Of Korea",
      "countrycode": "KR",
      "state": "",
      "codec": "HLS AAC",
      "bitrate": 414,
      "votes": 5047
    },
    {
      "stationuuid": "curated-kr-3043d560-4358-4583-9e29-9fce6777a09c",
      "name": "CBS 음악 FM",
      "url": "https://m-aac.cbs.co.kr/cbs939/_definst_/cbs939.stream/playlist.m3u8",
      "homepage": "",
      "favicon": "",
      "tags": [],
      "country": "The Republic Of Korea",
      "countrycode": "KR",
      "state": "",
      "codec": "HLS AAC",
      "bitrate": 98,
      "votes": 5627
    }
  ],
  "NL": [
    {
      "stationuuid": "curated-nl-962894ff-0601-11e8-ae97-52543be04c81",
      "name": "NPO Radio 1",
      "url": "http://icecast.omroep.nl/radio1-sb-aac",
      "homepage": "http://radio1.nl/",
      "favicon": "http://radio1.nl/apple-touch-icon.png",
      "tags": [
        "local news",
        "news"
      ],
      "country": "The Netherlands",
      "countrycode": "NL",
      "state": "",
      "codec": "AAC",
      "bitrate": 32,
      "votes": 6714
    },
    {
      "stationuuid": "curated-nl-961e3b9a-0601-11e8-ae97-52543be04c81",
      "name": "NPO Radio 2",
      "url": "http://icecast.omroep.nl/radio2-sb-aac",
      "homepage": "http://www.nporadio2.nl/",
      "favicon": "http://www.nporadio2.nl/apple-touch-icon.png",
      "tags": [],
      "country": "The Netherlands",
      "countrycode": "NL",
      "state": "",
      "codec": "AAC",
      "bitrate": 32,
      "votes": 5583
    },
    {
      "stationuuid": "curated-nl-bab49f31-13b2-11e8-ae97-52543be04c81",
      "name": "NPO 3FM",
      "url": "http://icecast.omroep.nl/3fm-sb-aac",
      "homepage": "https://www.npo3fm.nl/",
      "favicon": "https://www.npo3fm.nl/apple-touch-icon.png",
      "tags": [
        "top 40"
      ],
      "country": "The Netherlands",
      "countrycode": "NL",
      "state": "",
      "codec": "AAC",
      "bitrate": 32,
      "votes": 5365
    },
    {
      "stationuuid": "curated-nl-fd059cc5-b538-41c1-ae76-b8778a84c3db",
      "name": "Radio 538",
      "url": "http://playerservices.streamtheworld.com/api/livestream-redirect/RADIO538.mp3",
      "homepage": "https://www.538.nl/",
      "favicon": "https://www.538.nl/favicon.ico",
      "tags": [],
      "country": "The Netherlands",
      "countrycode": "NL",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 6993
    },
    {
      "stationuuid": "curated-nl-960f36b5-0601-11e8-ae97-52543be04c81",
      "name": "100% NL",
      "url": "http://stream.100p.nl/100pctnl.mp3",
      "homepage": "http://www.100p.nl/",
      "favicon": "",
      "tags": [],
      "country": "The Netherlands",
      "countrycode": "NL",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 7372
    }
  ],
  "AE": [
    {
      "stationuuid": "curated-ae-6b296117-aab3-405c-998c-a97fc7bf5590",
      "name": "City 1016",
      "url": "https://n07.radiojar.com/gmwyu8xdrxquv?_=760588&rj-tok=AAABkXoon2EAToxxtPXBLFkydw&rj-ttl=5",
      "homepage": "https://www.city1016.ae/",
      "favicon": "https://onlineradiofm.in/assets/image/radio/180/city-1016-india.jpg",
      "tags": [],
      "country": "The United Arab Emirates",
      "countrycode": "AE",
      "state": "Dubayy",
      "codec": "MP3",
      "bitrate": 0,
      "votes": 5148
    },
    {
      "stationuuid": "curated-ae-52d7a2a6-6613-4f05-ac3f-bea01ccbe951",
      "name": "Virgin Radio Dubai 104.4 FM",
      "url": "https://radio.virginradio.co.uk/stream",
      "homepage": "https://www.virginradiodubai.com/",
      "favicon": "https://www.virginradiodubai.com/favicon",
      "tags": [
        "variety"
      ],
      "country": "The United Arab Emirates",
      "countrycode": "AE",
      "state": "Dubayy",
      "codec": "MP3",
      "bitrate": 0,
      "votes": 5386
    }
  ],
  "MX": [
    {
      "stationuuid": "curated-mx-961844bb-0601-11e8-ae97-52543be04c81",
      "name": "W Radio Ciudad de México (XEW-AM 900 kHz, XEW-FM 96.9 MHz) Televisa Radio",
      "url": "http://15723.live.streamtheworld.com/W_RADIOAAC_SC",
      "homepage": "http://wradio.com.mx/",
      "favicon": "http://wradio.com.mx/pf/resources/wradiomx/favicon.ico?d=71",
      "tags": [
        "adult contemporary",
        "live sports",
        "local news",
        "mexico city"
      ],
      "country": "Mexico",
      "countrycode": "MX",
      "state": "Ciudad de México",
      "codec": "AAC+",
      "bitrate": 192,
      "votes": 14144
    },
    {
      "stationuuid": "curated-mx-f7b86f3f-3dc5-45a8-bc49-3ea840b27872",
      "name": "105.7 Reactor (CDMX) - 105.7 FM - XHOF-FM - IMER - Ciudad de México",
      "url": "https://securestreams7.autopo.st/?uri=http://184.164.75.138:8002/stream",
      "homepage": "https://www.imer.mx/reactor/",
      "favicon": "https://i.postimg.cc/rsjnnY3c/reactor.jpg",
      "tags": [
        "105.7 fm",
        "alternative rock",
        "cdmx",
        "concesión pública"
      ],
      "country": "Mexico",
      "countrycode": "MX",
      "state": "Ciudad de México",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 5027
    }
  ],
  "SE": [
    {
      "stationuuid": "curated-se-418fc299-18ff-478e-a2c8-4da07e1f3d28",
      "name": "Sveriges Radio P1",
      "url": "https://edge1.sr.se/p1-aac-320",
      "homepage": "https://www.sverigesradio/p1",
      "favicon": "https://sverigesradio.se/dist/images/apple-touch-icon-p1.png",
      "tags": [
        "culture",
        "news",
        "talk"
      ],
      "country": "Sweden",
      "countrycode": "SE",
      "state": "",
      "codec": "AAC",
      "bitrate": 312,
      "votes": 5071
    },
    {
      "stationuuid": "curated-se-01a0db86-1f60-4473-9601-1de61587b255",
      "name": "Sveriges Radio P3",
      "url": "https://edge1.sr.se/p3-aac-320",
      "homepage": "https://www.sverigesradio.se/p3",
      "favicon": "https://sverigesradio.se/dist/images/apple-touch-icon-p3.png",
      "tags": [
        "music",
        "youth"
      ],
      "country": "Sweden",
      "countrycode": "SE",
      "state": "",
      "codec": "AAC",
      "bitrate": 280,
      "votes": 5109
    },
    {
      "stationuuid": "curated-se-ac551e97-29fe-4eb2-979f-7438ad647d15",
      "name": "Sveriges Radio P4 Stockholm",
      "url": "https://edge1.sr.se/p4sth-aac-320",
      "homepage": "https://www.sverigesradio.se/stockholm",
      "favicon": "https://sverigesradio.se/dist/images/apple-touch-icon-p4.png",
      "tags": [],
      "country": "Sweden",
      "countrycode": "SE",
      "state": "",
      "codec": "AAC",
      "bitrate": 312,
      "votes": 5120
    },
    {
      "stationuuid": "curated-se-1d35c168-deb1-4751-a1e6-ae19fb3e7a3e",
      "name": "Sveriges radio P3 (mp3)",
      "url": "https://live1.sr.se/p3-mp3-96",
      "homepage": "https://sverigesradio.se/P3",
      "favicon": "https://sverigesradio.se/dist/images/apple-touch-icon-p3.png",
      "tags": [
        "public radio",
        "sveriges radio",
        "youth"
      ],
      "country": "Sweden",
      "countrycode": "SE",
      "state": "",
      "codec": "MP3",
      "bitrate": 160,
      "votes": 5422
    },
    {
      "stationuuid": "curated-se-2151bfe6-6792-4cbe-8c7c-2d9fe54fdbc0",
      "name": "Sveriges Radio P4 Dalarna",
      "url": "https://live1.sr.se/p4dala-aac-320",
      "homepage": "https://www.sverigesradio.se/nyheter/p4-dalarna",
      "favicon": "",
      "tags": [
        "local"
      ],
      "country": "Sweden",
      "countrycode": "SE",
      "state": "Dalarnas län [SE-20]",
      "codec": "AAC",
      "bitrate": 336,
      "votes": 5009
    },
    {
      "stationuuid": "curated-se-0772676d-9fe4-4945-b63f-3e88e5aeb374",
      "name": "Mix Megapol 104,3",
      "url": "https://live-bauerse-fm.sharp-stream.com/mixmegapol_instream_se_mp3",
      "homepage": "https://radioplay.se/mixmegapol",
      "favicon": "https://assets.planetradio.co.uk/img/ConfigWebListenBarLogoImageUrl/451.jpg",
      "tags": [
        "pop"
      ],
      "country": "Sweden",
      "countrycode": "SE",
      "state": "Stockholms län [SE-01]",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 5245
    }
  ],
  "AR": [
    {
      "stationuuid": "curated-ar-ae7694a3-d499-11e9-a861-52543be04c81",
      "name": "Radio Con Vos 89.9",
      "url": "https://server1.stweb.tv/rcvos/live/playlist.m3u8",
      "homepage": "https://www.radioconvos.com.ar/",
      "favicon": "",
      "tags": [
        "news",
        "pop",
        "rock"
      ],
      "country": "Argentina",
      "countrycode": "AR",
      "state": "Ciudad Autónoma de Buenos Aires",
      "codec": "HLS AAC",
      "bitrate": 66,
      "votes": 8159
    },
    {
      "stationuuid": "curated-ar-a7675c0e-e477-473a-a6c5-d1447dac982e",
      "name": "Vorterix",
      "url": "https://ice2.edge-apps.net/radio1_high-20057.audio",
      "homepage": "https://www.vorterix.com/",
      "favicon": "",
      "tags": [],
      "country": "Argentina",
      "countrycode": "AR",
      "state": "Ciudad Autónoma de Buenos Aires",
      "codec": "AAC+",
      "bitrate": 56,
      "votes": 5032
    },
    {
      "stationuuid": "curated-ar-961a458f-0601-11e8-ae97-52543be04c81",
      "name": "Radio Nacional Folklorica 98.7",
      "url": "http://sa.mp3.icecast.magma.edge-access.net:7200/sc_rad38",
      "homepage": "http://www.nacionalfolklorica.com.ar/",
      "favicon": "",
      "tags": [
        "buenos aires",
        "folk",
        "public radio"
      ],
      "country": "Argentina",
      "countrycode": "AR",
      "state": "",
      "codec": "MP3",
      "bitrate": 160,
      "votes": 7727
    }
  ],
  "CH": [
    {
      "stationuuid": "curated-ch-960e57c5-0601-11e8-ae97-52543be04c81",
      "name": "SRF 1",
      "url": "http://stream.srg-ssr.ch/m/drs1/mp3_128",
      "homepage": "http://ww.srf.ch/radio-srf-1",
      "favicon": "",
      "tags": [
        "public radio",
        "srg ssr"
      ],
      "country": "Switzerland",
      "countrycode": "CH",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 6195
    },
    {
      "stationuuid": "curated-ch-be0048b7-70c2-4cc1-85dc-e6d0e00bba83",
      "name": "Radio SRF 3",
      "url": "https://stream.srg-ssr.ch/m/drs3/aacp_32",
      "homepage": "https://www.srf.ch/radio-srf-3",
      "favicon": "https://www.srf.ch/var/storage/assets/webpack/favicons/srf-apple-touch-icon.png",
      "tags": [
        "entertainment",
        "pop",
        "rock"
      ],
      "country": "Switzerland",
      "countrycode": "CH",
      "state": "",
      "codec": "AAC",
      "bitrate": 88,
      "votes": 5911
    },
    {
      "stationuuid": "curated-ch-cf430e7d-6fce-4931-8a53-5115acde3eb5",
      "name": "Radio Swiss Pop",
      "url": "http://stream.srg-ssr.ch/srgssr/rsp/aac/96",
      "homepage": "https://www.radioswisspop.ch/it",
      "favicon": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Radio_Swiss_Pop_Logo_2018.svg/2048px-Radio_Swiss_Pop_Logo_2018.svg.png",
      "tags": [
        "aac+",
        "pop",
        "srg ssr"
      ],
      "country": "Switzerland",
      "countrycode": "CH",
      "state": "",
      "codec": "AAC",
      "bitrate": 88,
      "votes": 8110
    },
    {
      "stationuuid": "curated-ch-766a0b33-3936-458b-ab92-db8500dccaf9",
      "name": "Radio Swiss Jazz (AAC 192)",
      "url": "https://stream.srg-ssr.ch/srgssr/rsj/aac/192",
      "homepage": "https://www.radioswissjazz.ch/de",
      "favicon": "https://www.radioswissjazz.ch/social-media/rsj-web.png",
      "tags": [
        "jazz",
        "srg ssr"
      ],
      "country": "Switzerland",
      "countrycode": "CH",
      "state": "",
      "codec": "AAC",
      "bitrate": 176,
      "votes": 5415
    }
  ],
  "TR": [
    {
      "stationuuid": "curated-tr-960c341d-0601-11e8-ae97-52543be04c81",
      "name": "NTV Radyo",
      "url": "http://46.20.3.207/listen.pls",
      "homepage": "http://www.ntvradyo.com.tr/Home",
      "favicon": "http://www.ntvradyo.com.tr/favicon.ico",
      "tags": [
        "haber",
        "haberler",
        "news",
        "türkçe"
      ],
      "country": "Türkiye",
      "countrycode": "TR",
      "state": "",
      "codec": "AAC+",
      "bitrate": 131,
      "votes": 15705
    },
    {
      "stationuuid": "curated-tr-4a59d1f8-8496-4197-b4b4-37febe87cf9b",
      "name": "TRT Türkü",
      "url": "https://rd-trtturku.medya.trt.com.tr/master_128.m3u8",
      "homepage": "https://www.trtdinle.com/channel/trt-turku-turk-halk-muzigi",
      "favicon": "",
      "tags": [],
      "country": "Türkiye",
      "countrycode": "TR",
      "state": "Ankara",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 7146
    },
    {
      "stationuuid": "curated-tr-b3e6320b-0ffc-4d4e-a999-2467897b17e6",
      "name": "Radyo Fenomen",
      "url": "https://live.radyofenomen.com/fenomen/128/icecast.audio",
      "homepage": "https://www.radyofenomen.com/",
      "favicon": "",
      "tags": [
        "turkey"
      ],
      "country": "Türkiye",
      "countrycode": "TR",
      "state": "",
      "codec": "AAC+",
      "bitrate": 56,
      "votes": 11973
    }
  ],
  "ZA": [
    {
      "stationuuid": "curated-za-e9167f0a-5551-4952-b9ec-e2fb66879fc9",
      "name": "5FM",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/5FMAAC.aac",
      "homepage": "https://www.5fm.co.za/5fm/",
      "favicon": "https://www.5fm.co.za/5fm/wp-content/uploads/2025/08/cropped-5FM-192x192.png",
      "tags": [],
      "country": "South Africa",
      "countrycode": "ZA",
      "state": "",
      "codec": "AAC+",
      "bitrate": 48,
      "votes": 5051
    },
    {
      "stationuuid": "curated-za-f8b2d07d-95ba-4553-a62b-92fcf0707904",
      "name": "Metro FM",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/METROFMAAC.aac",
      "homepage": "https://www.metrofm.co.za/metro-fm/",
      "favicon": "",
      "tags": [],
      "country": "South Africa",
      "countrycode": "ZA",
      "state": "",
      "codec": "AAC+",
      "bitrate": 48,
      "votes": 5094
    },
    {
      "stationuuid": "curated-za-0c5a3d4f-ecd6-430e-bcf4-f51ff1b13d1c",
      "name": "Talk Radio 702",
      "url": "https://playerservices.streamtheworld.com/api/livestream-redirect/FM702_192AAC.aac",
      "homepage": "https://www.primediaplus.com/station/702/",
      "favicon": "https://www.primediaplus.com/images/logos/logo-702.png",
      "tags": [],
      "country": "South Africa",
      "countrycode": "ZA",
      "state": "",
      "codec": "AAC+",
      "bitrate": 192,
      "votes": 5866
    },
    {
      "stationuuid": "curated-za-9610b7f6-0601-11e8-ae97-52543be04c81",
      "name": "947",
      "url": "http://28003.live.streamtheworld.com/FM947_SC",
      "homepage": "http://www.947.co.za/",
      "favicon": "",
      "tags": [
        "adult contemporary",
        "pop",
        "regional radio",
        "talk"
      ],
      "country": "South Africa",
      "countrycode": "ZA",
      "state": "",
      "codec": "MP3",
      "bitrate": 64,
      "votes": 6658
    },
    {
      "stationuuid": "curated-za-dfdd1b0a-2264-4e7a-bfdd-116b8b90cf32",
      "name": "Jacaranda FM",
      "url": "https://edge.iono.fm/xice/jacarandafm_live_medium.aac",
      "homepage": "https://www.jacarandafm.com/",
      "favicon": "https://turntable.kagiso.io/core/images/jacaranda/apple-touch-icon.png",
      "tags": [
        "adult contemporary",
        "pop",
        "regional radio",
        "talk"
      ],
      "country": "South Africa",
      "countrycode": "ZA",
      "state": "",
      "codec": "AAC+",
      "bitrate": 48,
      "votes": 5015
    }
  ],
  "SA": [
    {
      "stationuuid": "curated-sa-0bd2d571-7fc8-4158-8e8e-0635c9a330ad",
      "name": "MBC FM",
      "url": "https://radio-mbcfm.mbc.net/radio-mbcfm_1.m3u8",
      "homepage": "https://mbcmood.com/en",
      "favicon": "https://assets-new.mbcmood.com/mbc-mood/channel/6adb0cd12bdd7.png",
      "tags": [],
      "country": "Saudi Arabia",
      "countrycode": "SA",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5082
    },
    {
      "stationuuid": "curated-sa-a47b4a92-0fca-4e54-85c3-89df7456d8c7",
      "name": "Panorama FM",
      "url": "https://radio-panoramafm.mbc.net/radio-panoramafm_1.m3u8",
      "homepage": "https://mbcmood.com/en",
      "favicon": "",
      "tags": [],
      "country": "Saudi Arabia",
      "countrycode": "SA",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5035
    }
  ],
  "NZ": [
    {
      "stationuuid": "curated-nz-960b1670-0601-11e8-ae97-52543be04c81",
      "name": "RNZ National MP3",
      "url": "http://radionz-ice.streamguys.com/national.mp3",
      "homepage": "https://www.rnz.co.nz/national",
      "favicon": "https://www.rnz.co.nz/x/favicons/production/apple-touch-icon-14e8cc0d5e9a21845ce6a582e39617baeebe39d41412666ecebcdba7f3c1770a.png",
      "tags": [
        "features",
        "national affairs",
        "news"
      ],
      "country": "New Zealand",
      "countrycode": "NZ",
      "state": "Auckland",
      "codec": "MP3",
      "bitrate": 64,
      "votes": 8517
    },
    {
      "stationuuid": "curated-nz-2ef52514-f78f-483e-94b6-7b7a11d8808a",
      "name": "RNZ National AAC (128kbps)",
      "url": "http://radionz-ice.streamguys.com/National_aac128",
      "homepage": "https://www.rnz.co.nz/national",
      "favicon": "https://www.rnz.co.nz/x/favicons/production/apple-touch-icon-14e8cc0d5e9a21845ce6a582e39617baeebe39d41412666ecebcdba7f3c1770a.png",
      "tags": [
        "features",
        "national affairs",
        "news"
      ],
      "country": "New Zealand",
      "countrycode": "NZ",
      "state": "Auckland",
      "codec": "AAC",
      "bitrate": 128,
      "votes": 5260
    },
    {
      "stationuuid": "curated-nz-0f9588db-66d9-411f-800d-de63753e741c",
      "name": "George FM",
      "url": "https://mediaworks.streamguys1.com/george_net_icy",
      "homepage": "https://rova.nz/",
      "favicon": "https://s3-ap-southeast-2.amazonaws.com/the-radio-bureau/assets/22814443_10155347753227013_9008123902810078771_n.jpg",
      "tags": [],
      "country": "New Zealand",
      "countrycode": "NZ",
      "state": "Auckland",
      "codec": "AAC",
      "bitrate": 130,
      "votes": 5050
    }
  ],
  "RU": [
    {
      "stationuuid": "curated-ru-960b1967-0601-11e8-ae97-52543be04c81",
      "name": "Nashe Radio",
      "url": "http://nashe1.hostingradio.ru/nashe-128.mp3",
      "homepage": "http://www.nashe.ru/",
      "favicon": "https://www.nashe.ru/favicons/apple-touch-icon.png",
      "tags": [
        "live air"
      ],
      "country": "The Russian Federation",
      "countrycode": "RU",
      "state": "",
      "codec": "MP3",
      "bitrate": 0,
      "votes": 50463
    },
    {
      "stationuuid": "curated-ru-165eab56-4a14-11e9-a4d7-52543be04c81",
      "name": "DFM Дискач 90-х",
      "url": "https://dfm-disc90.hostingradio.ru/disc9096.aacp",
      "homepage": "https://dfm.ru/",
      "favicon": "",
      "tags": [
        "90-е",
        "eurodance",
        "nostalgia"
      ],
      "country": "The Russian Federation",
      "countrycode": "RU",
      "state": "Moskva",
      "codec": "AAC+",
      "bitrate": 96,
      "votes": 61619
    }
  ],
  "IE": [
    {
      "stationuuid": "curated-ie-bccbc87b-3ecf-489a-aacd-cd60249450c9",
      "name": "RTE Radio 1>",
      "url": "http://icecast.rte.ie/ieradio1",
      "homepage": "https://www.rte.ie/radio/radio1/",
      "favicon": "",
      "tags": [],
      "country": "Ireland",
      "countrycode": "IE",
      "state": "",
      "codec": "MP3",
      "bitrate": 160,
      "votes": 5065
    },
    {
      "stationuuid": "curated-ie-395c7b09-6311-44d2-9593-61185e2c6b7a",
      "name": "Newstalk Ireland",
      "url": "https://edge.audioxi.com/NT",
      "homepage": "https://www.newstalk.com/",
      "favicon": "https://www.newstalk.com/i/android-icon-192x192.png?v=6",
      "tags": [
        "news"
      ],
      "country": "Ireland",
      "countrycode": "IE",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 6006
    },
    {
      "stationuuid": "curated-ie-d0a1da9f-46b3-11e9-aa55-52543be04c81",
      "name": "Today FM",
      "url": "https://stream.audioxi.com/TD",
      "homepage": "https://www.todayfm.com/",
      "favicon": "https://www.todayfm.com/favicon.ico",
      "tags": [
        "alternative",
        "pop",
        "rock"
      ],
      "country": "Ireland",
      "countrycode": "IE",
      "state": "Dublin",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 7098
    }
  ],
  "TH": [
    {
      "stationuuid": "curated-th-0c1aae6c-8412-464b-91bd-bc06cd396ef9",
      "name": "Cool fahrenheit",
      "url": "https://coolism-web3rd.cdn.byteark.com/stream/1/",
      "homepage": "http://www.coolism.net/",
      "favicon": "http://www.coolism.net/favicon.ico",
      "tags": [],
      "country": "Thailand",
      "countrycode": "TH",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 6662
    },
    {
      "stationuuid": "curated-th-32b921c5-1c57-409d-b04e-413984b87958",
      "name": "Green Wave 106.5",
      "url": "https://atimehd2.smartclick.co.th/greenwave/hls/greenwave.m3u8",
      "homepage": "https://atime.live/greenwave",
      "favicon": "https://graph.facebook.com/GreenwaveOfficial/picture?width=1024&height=1024",
      "tags": [
        "easy listening",
        "pop"
      ],
      "country": "Thailand",
      "countrycode": "TH",
      "state": "Krung Thep Maha Nakhon",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5005
    },
    {
      "stationuuid": "curated-th-efd7fee5-f369-457c-8a5a-4ef3d2069b4b",
      "name": "EFM 94",
      "url": "https://atimehd2.smartclick.co.th/efm/hls/efm.m3u8",
      "homepage": "https://atime.live/efm",
      "favicon": "https://cdn-profiles.tunein.com/s351034/images/logog.png",
      "tags": [
        "pop",
        "talk"
      ],
      "country": "Thailand",
      "countrycode": "TH",
      "state": "Krung Thep Maha Nakhon",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5001
    }
  ],
  "PK": [
    {
      "stationuuid": "curated-pk-daed4a04-0bca-4296-a5b4-cb19a0887812",
      "name": "City FM 89",
      "url": "https://radio.cityfm89.com/stream",
      "homepage": "https://cityfm89.com/",
      "favicon": "",
      "tags": [],
      "country": "Pakistan",
      "countrycode": "PK",
      "state": "",
      "codec": "AAC",
      "bitrate": 96,
      "votes": 5473
    },
    {
      "stationuuid": "curated-pk-4413f4de-4a87-4835-8525-a80a23b3d39f",
      "name": "FM 100 Pakistan",
      "url": "http://162.244.80.118:4900/;stream.mp3",
      "homepage": "http://fm100pakistan.com/",
      "favicon": "http://fm100pakistan.com/favicon.ico",
      "tags": [
        "folk",
        "islamic",
        "talk"
      ],
      "country": "Pakistan",
      "countrycode": "PK",
      "state": "",
      "codec": "MP3",
      "bitrate": 32,
      "votes": 16731
    },
    {
      "stationuuid": "curated-pk-7c4a79da-e5ad-44ea-a56a-e51634bfbef7",
      "name": "FM 100 Pakistan Islamabad",
      "url": "http://162.244.80.118:4900/stream.mp3?ver=604498",
      "homepage": "http://fm100pakistan.com/",
      "favicon": "http://fm100pakistan.com/favicon.ico",
      "tags": [],
      "country": "Pakistan",
      "countrycode": "PK",
      "state": "",
      "codec": "MP3",
      "bitrate": 32,
      "votes": 11276
    },
    {
      "stationuuid": "curated-pk-755d2c71-1bdd-45b0-a526-02f0e4754af5",
      "name": "Radio Pakistan Islamabad",
      "url": "https://whmsonic.radio.gov.pk:7003/stream",
      "homepage": "https://radio.gov.pk/",
      "favicon": "",
      "tags": [],
      "country": "Pakistan",
      "countrycode": "PK",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 12138
    },
    {
      "stationuuid": "curated-pk-7a1339a6-c0ef-41b1-9d5b-9fa469ef3463",
      "name": "Radio Pakistan Multan MW",
      "url": "https://whmsonic.radio.gov.pk:8034/stream",
      "homepage": "https://radio.gov.pk/",
      "favicon": "",
      "tags": [],
      "country": "Pakistan",
      "countrycode": "PK",
      "state": "Punjab",
      "codec": "MP3",
      "bitrate": 96,
      "votes": 12880
    }
  ],
  "PT": [
    {
      "stationuuid": "curated-pt-856155ee-f434-4a45-9225-391c0e618b8b",
      "name": "RFM",
      "url": "https://23603.live.streamtheworld.com/RFMAAC.aac",
      "homepage": "https://rfm.sapo.pt/",
      "favicon": "https://rfmsite-images.azureedge.net/icons/touch-icon-iphone-retina.png",
      "tags": [
        "64kbps"
      ],
      "country": "Portugal",
      "countrycode": "PT",
      "state": "",
      "codec": "AAC+",
      "bitrate": 64,
      "votes": 17157
    },
    {
      "stationuuid": "curated-pt-a1259280-4e93-47f9-b524-d491e9b622be",
      "name": "Radio Comercial Rock",
      "url": "https://stream-icy.bauermedia.pt/rcrock.aac",
      "homepage": "https://radiocomercial.pt/",
      "favicon": "https://cdn.onlineradiobox.com/img/l/6/79496.v16.png",
      "tags": [
        "rock"
      ],
      "country": "Portugal",
      "countrycode": "PT",
      "state": "",
      "codec": "AAC",
      "bitrate": 127,
      "votes": 5111
    },
    {
      "stationuuid": "curated-pt-8d71b081-833c-4ab2-a8a2-ada5d85cf0a1",
      "name": "Radio Comercial Portugal",
      "url": "https://stream-icy.bauermedia.pt/rctuga.aac",
      "homepage": "https://radiocomercial.pt/",
      "favicon": "https://media.bauerradio.com/image/upload/c_crop,g_custom/v1763806752/brand_manager/stations/yc8sxrm0mataidq23uhi.pngsxrm0mataidq23uhi.png",
      "tags": [],
      "country": "Portugal",
      "countrycode": "PT",
      "state": "",
      "codec": "AAC",
      "bitrate": 127,
      "votes": 5012
    },
    {
      "stationuuid": "curated-pt-8267a9f9-e776-4b59-90e5-1179dfe1ad40",
      "name": "Antena 1 (Portugal)",
      "url": "https://streaming-live.rtp.pt/liveradio/antena180a/playlist.m3u8?DVR",
      "homepage": "https://www.rtp.pt/",
      "favicon": "https://www.celsoazevedo.com/files/2022/antena-1.png",
      "tags": [
        "news",
        "sports",
        "talk"
      ],
      "country": "Portugal",
      "countrycode": "PT",
      "state": "",
      "codec": "HLS AAC",
      "bitrate": 172,
      "votes": 5124
    },
    {
      "stationuuid": "curated-pt-326c6f7c-08d6-49da-9a4b-a6a634e77e3f",
      "name": "Antena 1 Açores (Portugal)",
      "url": "https://streaming-live.rtp.pt/liveradio/antena1acores80a/playlist.m3u8",
      "homepage": "https://www.rtp.pt/play/direto/antena1acores",
      "favicon": "https://www.celsoazevedo.com/files/2022/11/antena-1-acores.png",
      "tags": [
        "acores",
        "antena 1",
        "antena 1 açores",
        "azores"
      ],
      "country": "Portugal",
      "countrycode": "PT",
      "state": "Região Autónoma dos Açores",
      "codec": "HLS AAC",
      "bitrate": 167,
      "votes": 5306
    },
    {
      "stationuuid": "curated-pt-cc461784-3150-4a34-81c5-2116fe024740",
      "name": "TSF Rádio Notícias",
      "url": "https://directo.tsf.pt/tsfdirecto.mp3",
      "homepage": "https://www.tsf.pt/",
      "favicon": "https://www.celsoazevedo.com/files/2024/tsf.png",
      "tags": [
        "desporto",
        "futebol",
        "notícias",
        "portugal"
      ],
      "country": "Portugal",
      "countrycode": "PT",
      "state": "Lisboa",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 6371
    }
  ],
  "PL": [
    {
      "stationuuid": "curated-pl-960d9241-0601-11e8-ae97-52543be04c81",
      "name": "RMF FM",
      "url": "http://195.150.20.9/RMFFM48",
      "homepage": "http://www.rmf.fm/",
      "favicon": "http://www.rmf.fm/assets/images/favicon/apple-icon-120x120.png?3",
      "tags": [
        "pop"
      ],
      "country": "Poland",
      "countrycode": "PL",
      "state": "Małopolskie",
      "codec": "AAC+",
      "bitrate": 48,
      "votes": 63412
    },
    {
      "stationuuid": "curated-pl-97b1aec1-dad3-4551-8cc5-07965bbcb93f",
      "name": "Radio RMF FM",
      "url": "http://195.150.20.5/rmf_fm",
      "homepage": "http://www.rmf.fm/",
      "favicon": "http://www.rmf.fm/assets/images/favicon/apple-icon-120x120.png?3",
      "tags": [
        "classical"
      ],
      "country": "Poland",
      "countrycode": "PL",
      "state": "",
      "codec": "MP3",
      "bitrate": 128,
      "votes": 7182
    },
    {
      "stationuuid": "curated-pl-7eb13e53-ddc3-46a6-8b42-fa71c84c5954",
      "name": "Polskie Radio Trójka",
      "url": "https://stream13.polskieradio.pl/pr3/pr3.sdp/chunklist_w476233979.m3u8",
      "homepage": "https://trojka.polskieradio.pl/",
      "favicon": "https://static2.mytuner.mobi/media/tvos_radios/260/polskie-radio-program-iii-pr3-trojka.00c2edf5.png",
      "tags": [],
      "country": "Poland",
      "countrycode": "PL",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5256
    }
  ],
  "ID": [
    {
      "stationuuid": "curated-id-c3d1e054-d320-47e1-9998-512bf9f90d4f",
      "name": "RRI Pro 3 KBRN",
      "url": "https://stream-node0.rri.co.id/streaming/14/9014/kbrn.mp3",
      "homepage": "https://rri.co.id/",
      "favicon": "",
      "tags": [
        "music",
        "national",
        "network",
        "news and talk"
      ],
      "country": "Indonesia",
      "countrycode": "ID",
      "state": "",
      "codec": "AAC+",
      "bitrate": 128,
      "votes": 9312
    },
    {
      "stationuuid": "curated-id-733bf2b1-fbaa-4d03-95ec-b70f58a03f66",
      "name": "RRI Pro 2 Jakarta",
      "url": "https://stream-node1.rri.co.id/streaming/25/9025/rrijakartapro2.mp3",
      "homepage": "https://www.rri.co.id/",
      "favicon": "https://ppid.rri.go.id/download/dokumen/pro_2.png/276134",
      "tags": [
        "hits"
      ],
      "country": "Indonesia",
      "countrycode": "ID",
      "state": "Jakarta Raya",
      "codec": "AAC+",
      "bitrate": 64,
      "votes": 5043
    },
    {
      "stationuuid": "curated-id-1628187c-e965-4593-8f36-719c3dd9ad9b",
      "name": "Hard Rock FM",
      "url": "https://n06.radiojar.com/7csmg90fuqruv",
      "homepage": "https://hardrockfm.com/",
      "favicon": "https://static2.mytuner.mobi/media/tvos_radios/ez3L8yD3b3.png",
      "tags": [
        "rock"
      ],
      "country": "Indonesia",
      "countrycode": "ID",
      "state": "",
      "codec": "AAC",
      "bitrate": 0,
      "votes": 5030
    },
    {
      "stationuuid": "curated-id-c2b1c572-59f5-4334-a17f-9e04fcd682a2",
      "name": "Gen 98.7 FM Jakarta",
      "url": "http://103.246.184.62:1935/noice_genfm/genfm/chunklist_w279187457.m3u8",
      "homepage": "https://gen987fm.com/",
      "favicon": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT4VecqCqeZwK-c0osq91dVt4J3xf2ksm1U4g&usqp=CAU",
      "tags": [
        "alternative",
        "pop",
        "rock"
      ],
      "country": "Indonesia",
      "countrycode": "ID",
      "state": "",
      "codec": "HLS UNKNOWN",
      "bitrate": 0,
      "votes": 5167
    }
  ],
  "NO": []
};
