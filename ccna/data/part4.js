/* CCNA Simulator: questions for part 4, Network Services and Security. Format: see part1.js */
BANK.push(
{i:'41a',tp:'4.1',s:'Local user with a safe password',q:'You create a local user on a router. Which command stores the password as a strong hash?',
 o:[['`username admin secret S3cure-Pass`','The word "secret" stores a hash that cannot simply be turned back into the password.',1],
 ['`username admin password S3cure-Pass`','The word "password" stores it as readable text.'],
 ['`service password-encryption`','It hides readable passwords with the weak type 7, which anyone can reverse in seconds.'],
 ['`enable secret S3cure-Pass`','It protects privileged mode, but it does not create a user.']]},

{i:'41b',tp:'4.1',s:'About TACACS+',q:'Which two statements describe TACACS+ and not RADIUS?',
 o:[['It uses TCP port 49','TACACS+ runs over TCP. RADIUS runs over UDP, normally with the ports 1812 and 1813.',1],
 ['It encrypts the whole content of the packet','RADIUS hides only the password. TACACS+ encrypts everything after the header.',1],
 ['It joins login and permissions in one step','RADIUS does this. TACACS+ keeps the steps separate, so each command can be allowed or refused.'],
 ['It is the usual choice for Wi-Fi logins with 802.1X','802.1X works with RADIUS.'],
 ['It uses UDP port 1812','This is RADIUS.']]},

{i:'41c',tp:'4.1',x:1,s:'TACACS+ server is off',q:'The TACACS+ server does not answer at all. What happens when an admin logs in to this router?',
 out:`R1# show running-config | include aaa|username
aaa new-model
aaa authentication login default group tacacs+ local
username backup secret 9 $9$k1...`,
 o:[['The router checks the local users, so "backup" can log in','The list is read from left to right. "Local" is used when no TACACS+ server answers.',1],
 ['Nobody can log in until the server is back','This would be true without the word "local".'],
 ['Everyone can log in without a password','Only the method "none" at the end would do that.'],
 ['The router tries RADIUS next','RADIUS is not in the list.']]},

{i:'42a',tp:'4.2',s:'Router accepts files with SCP',q:'SSH and AAA already work on a router. You want to copy a new software file from your PC to the router with SCP. Which command do you add?',
 o:[['`ip scp server enable`','The router can now receive files over SSH, with encryption.',1],
 ['`ip http server`','This turns on the web page of the router, without encryption.'],
 ['`ip ftp username admin`','This is for the router as an FTP client, and FTP does not encrypt.'],
 ['`boot system flash:new.bin`','This chooses which file the router starts next time. It copies nothing.']]},

{i:'42b',tp:'4.2',s:'Send a backup safely',q:'You want to send the running configuration to a server, and nobody on the way may read it. Which command do you use?',
 o:[['`copy running-config scp:`','SCP runs over SSH, so the file and the password are encrypted.',1],
 ['`copy running-config tftp:`','TFTP has no login and no encryption.'],
 ['`copy running-config ftp:`','FTP sends the password and the file as readable text.'],
 ['`copy running-config startup-config`','This saves the configuration on the router itself, not on a server.']]},

{i:'43a',tp:'4.3',s:'Only one PC gets out',q:'As soon as one PC uses the internet, no other PC can. The office has one public address. What do you change?',
 out:`access-list 1 permit 192.168.10.0 0.0.0.255
ip nat pool OUT 203.0.113.5 203.0.113.5 netmask 255.255.255.252
ip nat inside source list 1 pool OUT`,
 o:[['Add the word `overload` to the last line','With overload (PAT), many PCs share one public address and are told apart by their port numbers.',1],
 ['Add more addresses to access-list 1','The list already allows the whole office network.'],
 ['Change `inside source` to `outside source`','This translates the addresses of the other side, which is not needed here.'],
 ['Give every PC a public address','The office has only one, and PAT solves it without more.']]},

{i:'43b',tp:'4.3',s:'No translation at all',q:'The PCs cannot reach the internet, and `show ip nat translations` is empty. The access list is correct. What is missing?',
 out:`interface GigabitEthernet0/0
 description LAN
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/1
 description Provider
 ip address 203.0.113.2 255.255.255.252
!
ip nat inside source list 1 interface Gi0/1 overload`,
 o:[['`ip nat outside` on Gi0/1','NAT works only between an inside and an outside interface. The outside one is not marked.',1],
 ['`ip nat inside` on Gi0/1','Then both interfaces would be inside, and there would still be no way out.'],
 ['`ip helper-address` on Gi0/0','This is for DHCP and has nothing to do with NAT.'],
 ['A public address on Gi0/0','The LAN side should keep its private address.']]},

{i:'43c',tp:'4.3',s:'Names of the addresses in NAT',q:'A PC in your office opens a web page. Match each address to its NAT name.',
 pairs:[['The private address of the PC','Inside local'],['The public address that the web server sees for the PC','Inside global'],['The public address of the web server','Outside global']],
 w:'Inside means your side, and outside means the other side. Local is the address as seen from inside, and global is the address as seen from the internet.'},

{i:'43d',tp:'4.3',x:1,s:'Web server behind NAT',q:'People on the internet must reach your web server 10.1.1.20 at the public address 203.0.113.20. The interfaces are already marked as inside and outside. Which command do you add?',
 o:[['`ip nat inside source static 10.1.1.20 203.0.113.20`','A static entry connects the two addresses in both directions. The inside address comes first.',1],
 ['`ip nat inside source static 203.0.113.20 10.1.1.20`','The order is wrong. The private address must come first.'],
 ['`ip nat inside source list 1 interface Gi0/1 overload`','This is for PCs that go out. It does not let new connections in.'],
 ['`ip route 203.0.113.20 255.255.255.255 10.1.1.20`','A route does not translate addresses.']]},

{i:'44a',tp:'4.4',s:'Mail does not arrive',q:'Staff can open www.example.com in a browser, but email sent to example.com from outside never arrives. Which DNS record do you check first?',
 o:[['MX','The MX record names the server that receives mail for the domain. If it is missing or wrong, the website still works but mail does not arrive.',1],
 ['A','An A record gives the IPv4 address of a name. The website opens, so the A record for www already works.'],
 ['CNAME','It makes one name an alias of another. It does not tell mail servers where to deliver.'],
 ['PTR','It turns an IP address back into a name. It can affect mail that you send, not mail that comes in.']]},

{i:'44b',tp:'4.4',s:'A name that follows another name',q:'Your website is on host7.example.net, and the provider sometimes changes its IP address. Which record for www.example.com always follows the right address?',
 o:[['CNAME','It says that www.example.com is another name for host7.example.net. The address is then looked up there.',1],
 ['A','An A record contains a fixed IPv4 address. You would have to change it each time.'],
 ['NS','It names the DNS servers of a domain.'],
 ['MX','It is only for mail.']]},

{i:'44c',tp:'4.4',s:'Only IPv6 devices have a problem',q:'Phones in a network with only IPv6 cannot open www.example.com. PCs with IPv4 can. The web server has an IPv6 address and answers on it. What is missing in DNS?',
 o:[['An AAAA record','AAAA gives the IPv6 address of a name. Without it, devices with only IPv6 get no address.',1],
 ['A second A record','An A record can hold only an IPv4 address.'],
 ['A PTR record','It is for the other direction, from address to name.'],
 ['An NS record','The name works for IPv4, so the DNS servers of the domain are found.']]},

{i:'44d',tp:'4.4',x:1,s:'Mail is refused by others',q:'Other mail servers refuse the mail that your new server sends. The reason in the message is "no reverse DNS". What do you ask for?',
 o:[['A PTR record for the IP address of your mail server','Reverse DNS looks up a name from an IP address, and this is the PTR record. The owner of the address, often your provider, sets it.',1],
 ['A new MX record for your domain','MX is for mail that you receive.'],
 ['A CNAME for your mail server','An alias does not help to find a name from an address.'],
 ['A shorter lifetime for the A record','The lifetime only says how long the answer is kept.']]},

{i:'45a',tp:'4.5',s:'Two offices, always connected',q:'Two offices must be connected through the internet all day. The users should not install or start anything. What do you build?',
 o:[['A site-to-site IPsec VPN between the two routers','The routers build the tunnel. For the users, the other office looks like a normal network.',1],
 ['A remote access VPN on each PC','This is for single people who travel or work from home. Each PC needs a program and a login.'],
 ['A trunk between the two routers','A trunk needs a direct Layer 2 link, not the internet.'],
 ['Port forwarding for every server','This opens the servers to everyone on the internet.']]},

{i:'45b',tp:'4.5',s:'Mode that hides the whole packet',q:'Which IPsec mode encrypts the whole original IP packet and puts a new IP header in front of it?',
 o:[['Tunnel mode','The original addresses are hidden inside. This is the normal mode between two sites.',1],
 ['Transport mode','It protects only the content. The original IP header stays readable.'],
 ['Aggressive mode','This is a way to negotiate IKE version 1, not a way to pack the data.'],
 ['Trunk mode','This is a mode for switch ports.']]},

{i:'45c',tp:'4.5',s:'Protocols inside IPsec',q:'Match each protocol to its job in IPsec.',
 pairs:[['Encrypts the data and checks that it was not changed','ESP'],['Checks that the data was not changed, but does not encrypt it','AH'],['Agrees on the keys and the settings before the data flows','IKE']],
 w:'ESP does almost all the work today, because encryption is usually needed. IKE uses UDP port 500, and also 4500 when NAT is on the way.'},

{i:'46a',tp:'4.6',s:'Everything is blocked',q:'You only wanted to block Telnet to the server 10.1.1.20. After you added this list, nothing works from 192.168.10.0/24 any more. What do you do?',
 out:`access-list 110 deny tcp 192.168.10.0 0.0.0.255 host 10.1.1.20 eq 23
!
interface GigabitEthernet0/0
 ip access-group 110 in`,
 o:[['Add `access-list 110 permit ip any any`','At the end of every list there is an invisible "deny everything". You must allow the rest yourself.',1],
 ['Change `in` to `out`','The list would then check other traffic, but it would still end with "deny everything".'],
 ['Change 23 to 22','22 is SSH. Everything else would still be blocked.'],
 ['Replace the wildcard with 255.255.255.0','Access lists use wildcard masks, and 0.0.0.255 is correct.']]},

{i:'46b',tp:'4.6',s:'A deny line that never works',q:'The second line should block web traffic to 10.1.1.20, but users still reach the website. Why?',
 out:`R1# show access-lists WEB
Extended IP access list WEB
    10 permit ip any any (5120 matches)
    20 deny tcp any host 10.1.1.20 eq 80`,
 o:[['Line 10 allows everything first','The list is read from top to bottom and stops at the first match. Line 20 is never reached.',1],
 ['Line 20 has the wrong port','Port 80 is right for normal web traffic.'],
 ['The word "tcp" must be "ip"','A port number needs tcp or udp.'],
 ['A named list cannot filter ports','Named and numbered extended lists can both do it.']]},

{i:'46c',tp:'4.6',s:'Where to put a standard list',q:'A standard access list must stop 192.168.10.0/24 from reaching only one server network. Where do you place it?',
 o:[['Close to the server network','A standard list checks only the source. Placed near the source, it would block these users from everything.',1],
 ['Close to the users','This is right for extended lists, because they also check the target.'],
 ['On the internet router','This traffic does not pass there.'],
 ['On the switch port of each user','It is a lot of work, and it would block the users from everything.']]},

{i:'46d',tp:'4.6',x:1,s:'Allow only HTTPS',q:'Users in 172.16.4.0/24 may open only HTTPS on the server 10.1.1.20. The list is placed inbound, near the users. Which line do you need?',
 o:[['`permit tcp 172.16.4.0 0.0.0.255 host 10.1.1.20 eq 443`','First the source with a wildcard mask, then the target and its port. HTTPS uses TCP 443.',1],
 ['`permit tcp 172.16.4.0 0.0.0.255 eq 443 host 10.1.1.20`','Here 443 is the port of the user. Users have random ports, and 443 is on the server.'],
 ['`permit tcp 172.16.4.0 255.255.255.0 host 10.1.1.20 eq 443`','Access lists use a wildcard mask, not a subnet mask.'],
 ['`permit ip 172.16.4.0 0.0.0.255 host 10.1.1.20`','This allows every service on the server, not only HTTPS.']]},

{i:'47a',tp:'4.7',s:'No addresses after DHCP snooping',q:'You turned on DHCP snooping for VLAN 10. Since then no PC gets an address. The DHCP server is behind the uplink Gi1/0/24. What do you do?',
 o:[['Enter `ip dhcp snooping trust` on Gi1/0/24','Answers from a DHCP server are allowed only on trusted ports. At first, all ports are untrusted.',1],
 ['Enter `ip dhcp snooping trust` on all user ports','Then anyone could connect a false DHCP server, and the protection would be gone.'],
 ['Raise the lease time on the server','The answers are dropped on the switch, so the server settings do not help.'],
 ['Turn on PortFast on Gi1/0/24','PortFast is for ports with end devices, not for an uplink.']]},

{i:'47b',tp:'4.7',x:1,s:'Printer with a fixed address',q:'Dynamic ARP inspection is on in VLAN 10. A printer with a fixed IP address on Gi1/0/8 no longer works. The PCs with DHCP work. Why?',
 out:`%SW_DAI-4-DHCP_SNOOPING_DENY: 1 Invalid ARPs (Req) on
Gi1/0/8, vlan 10.`,
 o:[['The printer has no entry in the DHCP snooping table','ARP inspection compares ARP messages with this table. A device without DHCP needs an ARP access list.',1],
 ['The printer has too many MAC addresses','That would be a message from port security.'],
 ['The printer needs a voice VLAN','Voice VLANs are for IP phones.'],
 ['Gi1/0/8 is blocked by spanning tree','The message is from ARP inspection (DAI), and the port is up.']]},

{i:'47c',tp:'4.7',s:'Second device on a protected port',q:'What happens to the frames of a second device on this port?',
 out:`SW1# show port-security interface gi1/0/7
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Security Violation Count   : 46`,
 o:[['They are dropped and counted, and the port stays up','This is the mode "restrict". It also sends a log message.',1],
 ['The port goes to err-disabled','This happens in the mode "shutdown", which is the normal setting.'],
 ['They are dropped, but nothing is counted','This is the mode "protect".'],
 ['They pass, because the port is Secure-up','Secure-up only means that the port works. The second device is still blocked.']]},

{i:'47d',tp:'4.7',s:'Protection on a switch',q:'Match each feature to the problem that it stops.',
 pairs:[['A false DHCP server gives out wrong addresses','DHCP snooping'],['A device lies about which MAC address belongs to an IP address','Dynamic ARP inspection'],['A PC pretends to be an IPv6 router','RA guard'],['Too much broadcast traffic fills the port','Storm control'],['An unknown device is plugged into a port','Port security']],
 w:'Dynamic ARP inspection needs DHCP snooping, because it uses the same table. RA guard drops router advertisements from ports where no router should be.'}
);
