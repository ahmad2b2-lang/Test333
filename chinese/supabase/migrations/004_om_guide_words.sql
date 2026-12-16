-- Core everyday Oromo words that Wiktionary lacks (or where a stem match gives a misleading meaning).
-- Marked source 'guide' so they are known to the spell-check and tap-a-word.
insert into om_extra (norm, english, ok, source, hits, checked_at) values
('eeyyee','yes',true,'guide',0,now()),('lakki','no',true,'guide',0,now()),('maal','what',true,'guide',0,now()),('eessa','where',true,'guide',0,now()),
('yoom','when',true,'guide',0,now()),('eenyu','who',true,'guide',0,now()),('akkamitti','how',true,'guide',0,now()),('hin','not (comes before a verb)',true,'guide',0,now()),
('miti','is not',true,'guide',0,now()),('fi','and',true,'guide',0,now()),('garuu','but',true,'guide',0,now()),('gaarii','good',true,'guide',0,now()),
('baay''ee','very; a lot',true,'guide',0,now()),('xiqqoo','small; a little',true,'guide',0,now()),('guddaa','big',true,'guide',0,now()),('guyyaa','day',true,'guide',0,now()),
('har''a','today',true,'guide',0,now()),('boru','tomorrow',true,'guide',0,now()),('kaleessa','yesterday',true,'guide',0,now()),('galgala','evening',true,'guide',0,now()),
('torbee','week',true,'guide',0,now()),('isheen','she',true,'guide',0,now()),('mucaa','child',true,'guide',0,now()),('hiriyaa','friend',true,'guide',0,now()),
('nyaata','food',true,'guide',0,now()),('nyaachuu','to eat',true,'guide',0,now()),('nyaadhu','eat! (command)',true,'guide',0,now()),('dhuguu','to drink',true,'guide',0,now()),
('dhugi','drink! (command)',true,'guide',0,now()),('jaalladha','I love; I like',true,'guide',0,now()),('dhufe','came',true,'guide',0,now()),('daandii','road',true,'guide',0,now()),
('fayyaa','health',true,'guide',0,now()),('beela','hunger',true,'guide',0,now()),('dheebuu','thirst',true,'guide',0,now()),('galatoomi','thank you',true,'guide',0,now()),
('nagaatti','goodbye (go in peace)',true,'guide',0,now()),('dhiifama','sorry; excuse me',true,'guide',0,now()),('maaloo','please',true,'guide',0,now()),('sa''aatii','hour; clock',true,'guide',0,now()),
('sinii','small coffee cup',true,'guide',0,now()),('jabanaa','clay coffee pot',true,'guide',0,now()),('buddeena','bread',true,'guide',0,now()),('konkolaataa','car',true,'guide',0,now()),
('bajaajii','bajaj (three-wheeled taxi)',true,'guide',0,now()),('barumsa','lesson; education',true,'guide',0,now()),('haati','mother (as subject)',true,'guide',0,now()),('dubbachuu','to speak',true,'guide',0,now()),
('kee','your',true,'guide',0,now()),('ishee','her',true,'guide',0,now()),('isaa','his',true,'guide',0,now()),('amma','now',true,'guide',0,now()),
('as','here',true,'guide',0,now()),('achi','there',true,'guide',0,now()),('kana','this (object)',true,'guide',0,now()),('sana','that (object)',true,'guide',0,now()),
('mi''aawaa','tasty; sweet',true,'guide',0,now()),('jirta','you are (as in Akkam jirta? How are you?)',true,'guide',0,now()),('jira','is there; I am (as in Nagaa jira, I am fine)',true,'guide',0,now()),
('maqaan','name (as subject)',true,'guide',0,now()),('jedhama','is called',true,'guide',0,now())
on conflict (norm) do update set english = excluded.english, ok = true, source = 'guide', checked_at = now();
