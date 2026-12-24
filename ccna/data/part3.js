/* CCNA Simulator: questions for part 3, IP Routing. Format: see part1.js */
BANK.push(
{i:'31a',tp:'3.1',s:'Which route is used',q:'R1 receives a packet for 10.1.5.9. Which next hop does it use?',
 out:`R1# show ip route
Gateway of last resort is 10.0.0.14 to network 0.0.0.0

O     10.1.0.0/16 [110/20] via 10.0.0.2
S     10.1.5.0/24 [1/0] via 10.0.0.6
O     10.1.5.128/25 [110/30] via 10.0.0.10
S*    0.0.0.0/0 [1/0] via 10.0.0.14`,
 o:[['10.0.0.6','10.1.5.9 fits /16, /24 and the default route. The longest matching prefix wins, and that is /24.',1],
 ['10.0.0.10','10.1.5.128/25 covers only .128 to .255, so .9 is not in it.'],
 ['10.0.0.2','The /16 route fits, but the /24 route is more specific.'],
 ['10.0.0.14','The default route is used only when nothing else fits.']]},

{i:'31b',tp:'3.1',s:'Three sources, one network',q:'A router learns the same network 172.20.0.0/16 from OSPF, from eBGP and from a static route with normal settings. Which one goes into the routing table?',
 o:[['The static route','For the same prefix, the lowest administrative distance wins. Static is 1, eBGP is 20 and OSPF is 110.',1],
 ['The eBGP route','eBGP has the distance 20. That beats OSPF, but not the static route.'],
 ['The OSPF route','OSPF has the distance 110, the highest of the three.'],
 ['All three, and the router shares the traffic','Sharing works only for routes from the same source with the same metric.']]},

{i:'31c',tp:'3.1',s:'The two numbers in brackets',q:'A routing table shows this line. What does the number 65 mean?',
 out:`O     10.7.0.0/16 [110/65] via 10.0.0.2, 00:12:41,
                  GigabitEthernet0/0`,
 o:[['The metric, which is the OSPF cost of the way','The first number is the administrative distance (110 for OSPF), and the second one is the metric.',1],
 ['The administrative distance','That is the first number, 110.'],
 ['The number of routers on the way','OSPF counts cost, not routers.'],
 ['The age of the route in seconds','The age is shown as 00:12:41.']]},

{i:'31d',tp:'3.1',x:1,s:'One network, two next hops',q:'What does R1 do with traffic to 10.8.0.0/16?',
 out:`R1# show ip route ospf
O     10.8.0.0/16 [110/3] via 10.0.0.2, Gi0/0
                  [110/3] via 10.0.0.6, Gi0/1`,
 o:[['It shares the traffic between both ways','Both routes come from OSPF and have the same cost 3, so R1 uses both.',1],
 ['It uses 10.0.0.6 only if 10.0.0.2 fails','A backup way would not be in the routing table together with the first one.'],
 ['It sends every packet twice','Each packet goes out only once.'],
 ['It uses 10.0.0.2, because the address is lower','The lower address does not matter when the cost is the same.']]},

{i:'31e',tp:'3.1',s:'No route fits',q:'R1 receives a packet for 198.51.100.7. What happens?',
 out:`R1# show ip route
Gateway of last resort is not set

C     10.0.0.0/30 is directly connected, Gi0/0
L     10.0.0.1/32 is directly connected, Gi0/0
O     10.20.0.0/16 [110/2] via 10.0.0.2, Gi0/0`,
 o:[['R1 drops the packet','No route fits and there is no default route. R1 can report "unreachable" to the sender.',1],
 ['R1 sends it to 10.0.0.2','The route to 10.0.0.2 is only for 10.20.0.0/16.'],
 ['R1 sends it out of all interfaces','Routers never flood packets. Only switches flood frames with an unknown MAC address.'],
 ['R1 keeps it until a route appears','Routers do not wait for routes.']]},

{i:'31f',tp:'3.1',x:1,s:'Whom does the router trust most',q:'Put the sources of a route in order, from the most trusted to the least trusted.',
 seq:['Directly connected','Static route','eBGP','OSPF','RIP'],
 w:'These are the normal administrative distances: connected 0, static 1, eBGP 20, OSPF 110 and RIP 120. The lower number is more trusted.'},

{i:'32a',tp:'3.2',s:'Backup route through R3',q:'R1 learns 10.20.0.0/16 from R2 with OSPF. The backup link through R3 must be used only when that OSPF route is lost. Which command do you add on R1?',
 draw:{h:226,l:[['R1','R2'],['R2','HQ'],['R1','R3',1],['R3','HQ',1]],n:[['R1',58,113],['R2',172,45],['R3',172,181],['HQ',288,113,'Head office','10.20.0.0/16']],t:[[78,40,'OSPF',1],[78,55,'10.0.12.0/30'],[262,50,'OSPF',1],[74,182,'192.0.2.4/30'],[74,198,'Backup link',1],[98,152,'.5'],[136,152,'.6']]},
 o:[['`ip route 10.20.0.0 255.255.0.0 192.0.2.6 120`','The distance 120 is higher than 110 of OSPF. So the route waits in the background until OSPF loses its route. This is a floating static route.',1],
 ['`ip route 10.20.0.0 255.255.0.0 192.0.2.6`','Without a number the distance is 1. This route would replace the OSPF route at once.'],
 ['`ip route 10.20.0.0 255.255.0.0 192.0.2.6 90`','90 is lower than 110, so this route would win against OSPF too.'],
 ['`ip route 10.20.0.0 255.255.255.0 192.0.2.6 120`','This is a more specific network, only 10.20.0.x. It would be used at once for these addresses.']]},

{i:'32b',tp:'3.2',s:'Default route to the provider',q:'All traffic without a better route must go to the provider at 203.0.113.1. Which command do you use on the router?',
 o:[['`ip route 0.0.0.0 0.0.0.0 203.0.113.1`','Zero bits must match, so this route fits every address.',1],
 ['`ip route 0.0.0.0 255.255.255.255 203.0.113.1`','This mask means one single address, 0.0.0.0.'],
 ['`ip route 255.255.255.255 0.0.0.0 203.0.113.1`','The network and the mask are in the wrong order.'],
 ['`ip default-gateway 203.0.113.1`','This is for a switch that does not route. A router that routes ignores it.']]},

{i:'32c',tp:'3.2',s:'Route for a single server',q:'Only the traffic for the one server 10.5.5.9 must go through 10.0.0.2. The rest of 10.5.5.0/24 keeps its old way. Which command do you use?',
 o:[['`ip route 10.5.5.9 255.255.255.255 10.0.0.2`','The mask /32 means exactly one address. This is a host route, and it is always the most specific one.',1],
 ['`ip route 10.5.5.0 255.255.255.0 10.0.0.2`','This moves the whole network, not only the server.'],
 ['`ip route 10.5.5.9 255.255.255.0 10.0.0.2`','The router refuses it, because 10.5.5.9 is not a network address with this mask.'],
 ['`ip route 10.0.0.2 255.255.255.255 10.5.5.9`','The target and the next hop are swapped.']]},

{i:'32d',tp:'3.2',s:'IPv6 route to a link-local next hop',q:'R1 must reach 2001:db8:50::/64 through the neighbor FE80::2 on Gi0/0. Which command works?',
 o:[['`ipv6 route 2001:db8:50::/64 GigabitEthernet0/0 FE80::2`','A link-local address can exist on every link, so you must also name the interface.',1],
 ['`ipv6 route 2001:db8:50::/64 FE80::2`','The router refuses it and asks for an interface, because FE80::2 alone is not clear.'],
 ['`ip route 2001:db8:50::/64 FE80::2`','`ip route` is only for IPv4.'],
 ['`ipv6 route FE80::2 2001:db8:50::/64`','The target network must come first.']]},

{i:'32e',tp:'3.2',s:'The reply does not come back',q:'PC1 pings PC2. A capture shows that the request reaches PC2 and that PC2 sends a reply. PC1 never gets it. R1 has a static route to 192.168.2.0/24. What is missing?',
 draw:{h:150,l:[['PC1','R1'],['R1','R2'],['R2','PC2']],n:[['PC1',36,72],['R1',126,72],['R2',216,72],['PC2',306,72]],t:[[81,122,'192.168.1.0/24'],[171,30,'10.0.0.0/30'],[261,122,'192.168.2.0/24'],[158,62,'.1'],[184,62,'.2']]},
 o:[['A route to 192.168.1.0/24 on R2','R2 does not know the way back to PC1. A ping needs a route in both directions.',1],
 ['A route to 192.168.2.0/24 on R2','R2 is connected directly to this network, so it knows it already.'],
 ['A route to 192.168.1.0/24 on R1','R1 is connected directly to this network.'],
 ['A default gateway on PC2','Without a gateway, PC2 could not send the reply at all. The capture shows that it does, so its settings are fine.']]},

{i:'32f',tp:'3.2',s:'Static route is not in the table',q:'R1 has the line `ip route 10.30.0.0 255.255.0.0 10.0.0.9`, but `show ip route` does not show the route. Why?',
 out:`R1# show ip interface brief
Interface            IP-Address     Status  Protocol
GigabitEthernet0/0   10.0.0.1       up      up
GigabitEthernet0/1   10.0.0.10      down    down
GigabitEthernet0/2   192.168.10.1   up      up`,
 o:[['The interface toward the next hop is down','10.0.0.9 is reached through Gi0/1 (10.0.0.10). While this port is down, the router removes the route.',1],
 ['Static routes are shown only in the running configuration','A working static route is in the table, with the letter S.'],
 ['A routing protocol must run first','Static routes work without any protocol.'],
 ['The distance 1 is too high','1 is the best distance after a connected network.']]},

{i:'32g',tp:'3.2',x:1,s:'IPv6 default route',q:'Which command sends all IPv6 traffic without a better route to 2001:db8:1::1?',
 o:[['`ipv6 route ::/0 2001:db8:1::1`','::/0 fits every IPv6 address. It is the same idea as 0.0.0.0 0.0.0.0 in IPv4.',1],
 ['`ipv6 route ::/128 2001:db8:1::1`','/128 means one single address.'],
 ['`ipv6 route 0.0.0.0/0 2001:db8:1::1`','0.0.0.0 is the IPv4 form.'],
 ['`ipv6 route ff00::/8 2001:db8:1::1`','ff00::/8 is only the range for multicast addresses.']]},

{i:'33a',tp:'3.3',s:'No OSPF neighbor',q:'Two routers on the same Ethernet link can ping each other, but they never become OSPF neighbors. Which two differences between them can cause this?',
 o:[['The hello timers are different','Hello and dead timers must be the same on both sides.',1],
 ['The link is in a different area on each router','Both ends of a link must be in the same area.',1],
 ['The OSPF process numbers are different','The process number matters only inside one router.'],
 ['The router IDs are different','They must be different. Two routers with the same ID cannot be neighbors.'],
 ['The OSPF priorities are different','The priority only decides who becomes the designated router.']]},

{i:'33b',tp:'3.3',s:'Which router ID is chosen',q:'You start OSPF on R1 without setting a router ID. Which router ID does R1 use?',
 out:`R1# show ip interface brief
Interface            IP-Address     Status  Protocol
GigabitEthernet0/0   192.168.50.1   up      up
GigabitEthernet0/1   203.0.113.9    up      up
Loopback0            10.9.9.1       up      up`,
 o:[['10.9.9.1','Without a router ID set by hand, a loopback address wins, even when other addresses are higher.',1],
 ['203.0.113.9','It is the highest address, but it counts only when there is no loopback.'],
 ['192.168.50.1','The first interface has no advantage.'],
 ['0.0.0.1','OSPF takes the ID from an address or from your configuration.']]},

{i:'33c',tp:'3.3',s:'Designated router election',q:'Four routers on one Ethernet network start OSPF at the same time. Which ones become DR and BDR?',
 out:`Router  Priority  Router ID
------  --------  ---------
R1      1         4.4.4.4
R2      100       1.1.1.1
R3      0         9.9.9.9
R4      1         3.3.3.3`,
 o:[['R2 is DR and R1 is BDR','The highest priority wins, so R2 is first. R1 and R4 have the same priority, and R1 has the higher router ID.',1],
 ['R3 is DR and R2 is BDR','Priority 0 means that R3 never takes part in the election.'],
 ['R1 is DR and R4 is BDR','R2 has a higher priority than both.'],
 ['R2 is DR and R4 is BDR','With the same priority, the higher router ID wins. 4.4.4.4 beats 3.3.3.3.']]},

{i:'33d',tp:'3.3',s:'Network command with a wildcard',q:'You want OSPF to run on the interfaces in 10.20.4.0/22, in area 0. Which command do you enter under `router ospf 1`?',
 o:[['`network 10.20.4.0 0.0.3.255 area 0`','The wildcard mask is the opposite of the subnet mask. /22 is 255.255.252.0, so the wildcard is 0.0.3.255.',1],
 ['`network 10.20.4.0 0.0.4.255 area 0`','The wildcard is 255 minus each number of the mask: 255 - 252 = 3, not 4.'],
 ['`network 10.20.4.0 0.0.0.255 area 0`','This fits only 10.20.4.x, which is a /24.'],
 ['`network 10.20.4.0 0.0.3.255`','The area is missing, and OSPF needs it.']]},

{i:'33e',tp:'3.3',s:'FULL with a dash',q:'What does the dash after FULL tell you?',
 out:`R1# show ip ospf neighbor
Neighbor ID  Pri  State    Dead Time  Address
2.2.2.2      0    FULL/ -  00:00:36   10.0.12.2`,
 o:[['The link is point-to-point, so there is no DR or BDR','With only two routers on a link, a designated router is not needed. FULL means that everything works.',1],
 ['The neighbor is not ready yet','FULL is the final state. The routers have exchanged everything.'],
 ['The neighbor has no router ID','Its router ID is 2.2.2.2.'],
 ['OSPF uses no password on this link','The dash is about the role of the neighbor, not about authentication.']]},

{i:'33f',tp:'3.3',s:'Turn on OSPFv3',q:'The OSPFv3 process 1 exists on R1. How do you add the network on Gi0/0 to area 0 for IPv6?',
 o:[['With `ipv6 ospf 1 area 0` on Gi0/0','OSPFv3 is turned on directly on the interface.',1],
 ['With `network 2001:db8:1::/64 area 0` under the process','OSPFv3 has no network command.'],
 ['With `ip ospf 1 area 0` on Gi0/0','This turns on OSPFv2, which is for IPv4.'],
 ['With `ipv6 route ospf 1 area 0` in global mode','`ipv6 route` is only for static routes.']]},

{i:'33g',tp:'3.3',x:1,s:'OSPFv3 does not start',q:'R1 has only IPv6 addresses. OSPFv3 does not start and shows this message. What do you do?',
 out:`%OSPFv3-4-NORTRID: Process OSPFv3-1-IPv6 could not
pick a router-id, please configure manually`,
 o:[['Set a router ID such as 1.1.1.1 under the OSPFv3 process','The router ID has the form of an IPv4 address, also in OSPFv3. Without any IPv4 address, the router cannot choose one.',1],
 ['Set a router ID such as 2001:db8::1','The router ID is always written like an IPv4 address.'],
 ['Add IPv4 addresses to all interfaces','It would work, but it is not needed. One command solves it.'],
 ['Change the process number','The process number has nothing to do with the router ID.']]},

{i:'34a',tp:'3.4',s:'Gateway address with HSRP',q:'Which address do the PCs in this network use as their default gateway?',
 out:`R1# show standby brief
                 P indicates configured to preempt.
                 |
Interface  Grp  Pri P State   Active  Standby       Virtual IP
Gi0/0      10   110 P Active  local   192.168.10.3  192.168.10.1`,
 o:[['192.168.10.1','The PCs use the virtual address. Whichever router is active answers for it, so nothing changes on the PCs.',1],
 ['192.168.10.3','This is the real address of the standby router.'],
 ['The real address of R1 on Gi0/0','If R1 failed, the PCs would lose their gateway. The virtual address prevents that.'],
 ['224.0.0.2','HSRP version 1 uses it for its hello messages.']]},

{i:'34b',tp:'3.4',s:'The first router came back',q:'R1 has HSRP priority 120 and R2 has 100. R1 restarted. It is up again, but R2 stays active. Why?',
 o:[['Preempt is not turned on for R1','Without preempt, HSRP does not change the active router while it works, even if a better one comes back.',1],
 ['R2 has the higher priority','R1 has 120, and the higher number wins.'],
 ['HSRP needs a new virtual address after a restart','The virtual address stays the same.'],
 ['R1 must wait until R2 restarts, there is no other way','With `standby 10 preempt` on R1, it takes the active role back.']]},

{i:'34c',tp:'3.4',s:'Roles in HSRP and VRRP',q:'Match each role to its name.',
 pairs:[['HSRP: the router that forwards the traffic','Active'],['HSRP: the router that waits to take over','Standby'],['VRRP: the router that forwards the traffic','Master'],['VRRP: a router that waits to take over','Backup']],
 w:'Both protocols do the same job. HSRP is from Cisco, and VRRP is an open standard. In VRRP, preempt is on from the start. In HSRP you must turn it on.'},

{i:'34d',tp:'3.4',x:1,s:'Two active routers',q:'R1 and R2 are in the same HSRP group. `show standby brief` says "Active" and "local" on both routers. What is the most likely cause?',
 o:[['Their hello messages do not reach each other','Each router thinks it is alone and becomes active. Check the VLAN and the switches between them.',1],
 ['This is normal, because both routers share the traffic','In one group there is only one active router.'],
 ['Both routers have the same priority','Then the higher IP address decides, and there is still only one active router.'],
 ['Preempt is turned on for both routers','Preempt only lets the better router take over. It does not make two active ones.']]}
);
