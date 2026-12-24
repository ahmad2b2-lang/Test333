/* CCNA Simulator: questions for part 1, Network Infrastructure and Connectivity.
   i = id, tp = topic, s = short title, q = question, out = device output, draw = drawing,
   o = options [text, why, 1 if right], pairs = matching, seq = correct order, w = why (matching and order),
   g = numbers made by the app, x = 1: only in exams. `text` = code. */
BANK.push(
{i:'11a',tp:'1.1',s:'Slow printing',q:'Users say that printing is very slow. The switch port uses the default speed and duplex settings. What is the most likely cause?',
 out:`SW1# show interfaces gi1/0/5
GigabitEthernet1/0/5 is up, line protocol is up
  Description: Print server
  MTU 1500 bytes, BW 100000 Kbit/sec
  Half-duplex, 100Mb/s
  0 runts, 0 giants, 0 throttles
  0 input errors, 0 CRC, 0 frame
  6202 output errors, 8412 collisions
  0 babbles, 6202 late collision
  0 lost carrier, 0 no carrier`,
 o:[['The print server is set by hand to 100 Mb/s and full duplex','The switch still tries to negotiate, gets no answer, and falls back to half duplex. One side is half and the other is full. The late collisions show exactly that.',1],
 ['The port is in the wrong VLAN','A wrong VLAN stops the printing completely. It does not make it slow, and it does not cause collisions.'],
 ['Port security has shut the port down','Then the port would be down and err-disabled. Here it is up.'],
 ['The print server has the wrong default gateway','A gateway problem never shows up as late collisions on a switch port.']]},

{i:'11b',tp:'1.1',x:1,s:'CRC errors on a copper link',q:'A user on this port complains about slow file copies. Both ends run at full duplex and 1 Gb/s. What do you do first?',
 out:`SW1# show interfaces gi1/0/12
GigabitEthernet1/0/12 is up, line protocol is up
  Full-duplex, 1000Mb/s
  0 runts, 0 giants, 0 throttles
  43118 input errors, 43118 CRC, 0 frame
  0 output errors, 0 collisions
  0 babbles, 0 late collision`,
 o:[['Replace the network cable','CRC errors mean that frames arrive damaged. With the duplex correct and no collisions, a bad cable, a bad plug or electrical noise is the usual reason.',1],
 ['Set the port to half duplex','Both ends already agree on full duplex. Half duplex on one side would create a new fault.'],
 ['Move the port to another VLAN','The VLAN has no effect on whether frames arrive damaged.'],
 ['Give the PC a new IP address','CRC is checked on the frame, before anyone looks at an IP address.']]},

{i:'11c',tp:'1.1',s:'Two buildings, 6 km apart',q:'You must connect two buildings that are 6 km apart with one cable run at 1 Gb/s. Which cable type can do this?',
 o:[['Single-mode fiber','Single-mode fiber has a very thin core and laser light, so it covers many kilometers.',1],
 ['Multimode fiber, OM4','Multimode fiber is for short runs, mostly inside a building. At 1 Gb/s it reaches about 1 km at best.'],
 ['Cat 6A copper','Copper Ethernet with twisted pairs is limited to 100 m.'],
 ['Cat 5e copper','It carries 1 Gb/s, but only up to 100 m.']]},

{i:'11d',tp:'1.1',s:'Fiber link with weak light',q:'A fiber link between two switches is down. The modules on both ends are the same type and were working yesterday. What do you check first?',
 out:`SW1# show interfaces te1/1/1 transceiver

         Temp.    Volt.  Tx Power  Rx Power
Port     (C)      (V)    (dBm)     (dBm)
-------  -------  -----  --------  --------
Te1/1/1  34.2     3.28   -2.3      -31.5`,
 o:[['The fiber cable and its connectors','The module sends light normally (Tx), but almost no light comes in (Rx). A dirty connector, a sharp bend or a broken fiber explains this.',1],
 ['The native VLAN on both sides','A native VLAN mismatch gives a warning, but the link stays up and the light level does not change.'],
 ['The duplex setting','Duplex problems do not lower the light that arrives.'],
 ['The spanning tree priority','Spanning tree works only after the link is up.']]},

{i:'11e',tp:'1.1',s:'Crossover cables',q:'Two old devices have no auto-MDIX. Which two connections need a crossover cable?',
 o:[['Switch to switch','Both switches send on the same pins, so the cable must cross the pairs.',1],
 ['PC to router','A PC and a router send on the same pins (1 and 2), so the cable must cross the pairs.',1],
 ['PC to switch','The switch already receives on the pins where the PC sends. A straight cable is right.'],
 ['Switch to router','The router sends on pins 1 and 2 and the switch listens there. A straight cable is right.'],
 ['Switch to printer','A printer behaves like a PC, so a straight cable is right.']]},

{i:'12a',tp:'1.2',s:'What containers share',q:'What do all containers on one host share, while each virtual machine has its own?',
 o:[['The operating system kernel','Containers use the kernel of the host. That makes them small and quick to start. Every virtual machine boots its own full operating system.',1],
 ['The application files','Each container brings its own application and libraries.'],
 ['The IP address','Containers and virtual machines can both have their own addresses.'],
 ['The user passwords','Accounts are separate for each container and each virtual machine.']]},

{i:'12b',tp:'1.2',s:'Hypervisor on bare metal',q:'A company wants to run 30 virtual machines on one server. The hypervisor must run directly on the hardware, without Windows or Linux below it. What do they need?',
 o:[['A type 1 hypervisor','Type 1 runs directly on the hardware (bare metal). It is the normal choice for data centers.',1],
 ['A type 2 hypervisor','Type 2 is a program inside a normal operating system, for example on a laptop.'],
 ['A container engine','A container engine runs containers on top of an operating system. It does not run virtual machines.'],
 ['A virtual switch','A virtual switch connects virtual machines to the network. It does not run them.']]},

{i:'12c',tp:'1.2',x:1,s:'Words of virtualization',q:'Match each word to its job.',
 pairs:[['Shares the hardware of one server between several operating systems','Hypervisor'],
 ['A complete computer in software, with its own operating system','Virtual machine'],
 ['One application with its libraries, on the kernel of the host','Container'],
 ['Connects virtual machines on the same host to each other and to the real network','Virtual switch']],
 w:'The hypervisor runs virtual machines, and each of them has a full operating system. A container is lighter because it has no operating system of its own. The virtual switch does the job of a real switch inside the server.'},

{i:'13a',tp:'1.3',s:'Last usable address',g:'last'},
{i:'13b',tp:'1.3',s:'The right mask for a number of devices',g:'fit'},
{i:'13c',tp:'1.3',s:'Two addresses in one subnet',g:'same'},

{i:'13d',tp:'1.3',s:'Local works, internet does not',q:'This PC can print on the printer 192.168.14.90, but it cannot open any website or reach any other network. What is wrong?',
 out:`C:\\> ipconfig

Ethernet adapter Ethernet:
   IPv4 Address. . . . : 192.168.14.77
   Subnet Mask . . . . : 255.255.255.192
   Default Gateway . . : 192.168.14.1`,
 o:[['The default gateway is in another subnet','With 255.255.255.192 the blocks go up by 64. The PC is in 192.168.14.64 to 192.168.14.127, and the gateway .1 is outside it.',1],
 ['The PC has the broadcast address','The broadcast address of this subnet is 192.168.14.127, not .77.'],
 ['The subnet mask is not valid','255.255.255.192 is a normal mask. It is the same as /26.'],
 ['The PC needs a public address','192.168.x.x is private, and that is normal. The router translates it with NAT.']]},

{i:'13e',tp:'1.3',x:1,s:'Private addresses',q:'Which two addresses are private IPv4 addresses?',
 o:[['172.31.40.9','The range 172.16.0.0 to 172.31.255.255 is private.',1],
 ['10.255.3.1','Everything that starts with 10 is private.',1],
 ['172.32.1.9','The private range ends at 172.31.255.255, so this one is public.'],
 ['192.169.4.4','Only 192.168.x.x is private. This is 192.169.'],
 ['11.0.0.1','Only 10.x.x.x is private.']]},

{i:'13f',tp:'1.3',s:'An address that starts with 169.254',q:'A PC is set to get its address automatically. It shows 169.254.23.8 with the mask 255.255.0.0. What does this tell you?',
 o:[['The PC got no answer from a DHCP server','Windows and macOS choose an address in 169.254.0.0/16 by themselves when no DHCP server answers.',1],
 ['The PC has a public address','169.254.0.0/16 is only for the local link. Routers do not forward it.'],
 ['The DNS server is wrong','A DNS fault does not change the address of the PC.'],
 ['Another device has the same address','A conflict gives a warning about a duplicate address. It is not the normal reason for 169.254.']]},

{i:'14a',tp:'1.4',s:'EUI-64 address',q:'A router interface has the MAC address 001A.2B3C.4D5E. You configure `ipv6 address 2001:db8:1:5::/64 eui-64`. Which address does it get?',
 o:[['`2001:db8:1:5:21a:2bff:fe3c:4d5e`','FFFE goes into the middle of the MAC address, and the seventh bit is flipped, so 00 becomes 02.',1],
 ['`2001:db8:1:5:1a:2bff:fe3c:4d5e`','FFFE is in the right place, but the seventh bit was not flipped.'],
 ['`2001:db8:1:5:21a:2b3c:fffe:4d5e`','FFFE must be exactly in the middle, after the first three bytes of the MAC address.'],
 ['`2001:db8:1:5:21a:2bff:ff3c:4d5e`','The inserted part is FFFE, not FFFF.']]},

{i:'14b',tp:'1.4',s:'Link-local address',q:'Which address is a link-local address, used only on one link?',
 o:[['`fe80::1c2:33`','Link-local addresses are in fe80::/10. Every IPv6 interface has one.',1],
 ['`fd12:3456:789a::1`','fc00::/7 is for unique local addresses. They can be routed inside a company.'],
 ['`2001:db8:4::1`','This is a global unicast address (this range is for examples).'],
 ['`ff02::1`','ff00::/8 is multicast. This one means all nodes on the link.']]},

{i:'14c',tp:'1.4',s:'Short form of an address',q:'Which is a correct short form of `2001:0db8:0000:0000:0040:0000:0000:0001`?',
 o:[['`2001:db8::40:0:0:1`','The zeros at the start of each group are dropped, and one group of zeros becomes two colons.',1],
 ['`2001:db8::40::1`','Two colons can appear only once. Otherwise nobody knows how many zeros each one stands for.'],
 ['`2001:db8::4:0:0:1`','Only zeros at the start of a group can go. 0040 becomes 40, not 4.'],
 ['`2001:db8::40:1`','This stands for another address, because the zeros between 40 and 1 are missing.']]},

{i:'14d',tp:'1.4',s:'PC cannot ping its IPv6 gateway',q:'A PC with the address 2001:db8:10:40::25/64 is connected to Gi0/0. It cannot ping 2001:db8:10:4::1. What is the cause?',
 out:`R1# show ipv6 interface brief
GigabitEthernet0/0     [up/up]
    FE80::1
    2001:DB8:10:4::1
GigabitEthernet0/1     [up/up]
    FE80::1
    2001:DB8:10:5::1`,
 o:[['The PC and the router have different prefixes','With /64 the first four groups must be the same. The PC has 10:40 and the router has 10:4. These are different networks.',1],
 ['The router uses FE80::1 on two interfaces','That is allowed. A link-local address must be unique only on its own link.'],
 ['The PC address must end in ::1','Any free address in the prefix is fine.'],
 ['The interface needs a /128 prefix','/64 is the normal size for a network with PCs. /128 is one single address.']]},

{i:'14e',tp:'1.4',x:1,s:'How many /64 networks',q:'A site receives the prefix 2001:db8:70::/48. How many /64 networks can it make?',
 o:[['65,536','There are 16 bits between /48 and /64, and 2 to the power of 16 is 65,536.',1],
 ['65,534','You subtract 2 only when you count IPv4 host addresses, not networks.'],
 ['256','That is 8 bits, for example from /56 to /64.'],
 ['16','16 is the number of bits, not the number of networks.']]},

{i:'15a',tp:'1.5',s:'Channels in 2.4 GHz',q:'Three access points stand close to each other and use 2.4 GHz with 20 MHz channels. Which channels avoid overlap?',
 o:[['1, 6 and 11','These three channels are far enough apart, so they do not overlap.',1],
 ['1, 4 and 8','A 20 MHz channel needs a distance of 5 numbers. 1 and 4 overlap, and so do 4 and 8.'],
 ['1, 2 and 3','Neighboring channel numbers overlap almost completely.'],
 ['6, 6 and 6','On the same channel, all three share the same air time and slow each other down.']]},

{i:'15b',tp:'1.5',x:1,s:'5 GHz and 2.4 GHz',q:'Which two statements about 5 GHz are true, compared with 2.4 GHz?',
 o:[['It has more channels that do not overlap','5 GHz has many 20 MHz channels, while 2.4 GHz has only three that do not overlap.',1],
 ['Its signal gets weaker faster behind walls','A higher frequency loses more strength in walls and over distance.',1],
 ['Microwave ovens disturb it more','Microwave ovens disturb 2.4 GHz.'],
 ['It works only with WPA3','The security protocol does not depend on the band.'],
 ['It reaches farther with the same power','It is the other way round: 2.4 GHz reaches farther.']]},

{i:'15c',tp:'1.5',s:'Wi-Fi with personal logins',q:'Every employee must join the office Wi-Fi with their own company user name. When someone leaves, only that account is closed. What do you use?',
 o:[['WPA3-Enterprise with 802.1X','Enterprise mode checks each person against a RADIUS server, so you can close a single account.',1],
 ['WPA3-Personal','Personal mode uses one shared password for everyone. You would have to change it for all.'],
 ['WEP with a long key','WEP is broken and must not be used. It also has one shared key.'],
 ['An open network with a hidden name','Hiding the name is not security. Nothing is checked or encrypted.']]},

{i:'15d',tp:'1.5',s:'Slow Wi-Fi at lunch time',q:'In the staff kitchen the 2.4 GHz Wi-Fi is slow every day from 12:00 to 13:00. The rest of the day it is fine. What helps most?',
 o:[['Let the devices there use 5 GHz','A microwave oven sends noise in the 2.4 GHz band. 5 GHz is not affected by it.',1],
 ['Choose a longer Wi-Fi password','The password has no effect on radio noise.'],
 ['Move the access point to another VLAN','The problem is in the air, not in the wired network.'],
 ['Give the devices fixed IP addresses','The addresses work. The signal is disturbed.']]},

{i:'16a',tp:'1.6',s:'Commands on Windows, Linux and macOS',q:'Match each command to its job.',
 pairs:[['Windows: show all IP settings, with MAC address and DNS servers','ipconfig /all'],
 ['Linux: show the addresses of all interfaces','ip address'],
 ['Windows: show the routers on the way to a target','tracert'],
 ['Linux and macOS: show the routers on the way to a target','traceroute']],
 w:'`tracert` and `traceroute` do the same job, but the name depends on the system. `ip address` is the Linux command, and macOS still uses `ifconfig` for it.'},

{i:'16b',tp:'1.6',s:'Ping works, names do not',q:'A laptop can ping 8.8.8.8, but the browser cannot open any website by its name. What is the most likely fault?',
 o:[['The laptop has a wrong DNS server','The ping proves that the cable, the address, the gateway and the internet link all work. Only the change from names to addresses fails.',1],
 ['The default gateway is missing','Without a gateway, the ping to 8.8.8.8 would fail too.'],
 ['The network cable is damaged','Then the ping would fail or lose packets.'],
 ['The laptop has a duplicate IP address','That would also disturb the ping.']]},

{i:'16c',tp:'1.6',s:'Check from near to far',q:'A PC cannot open a website. Put the checks in order, from the PC outward.',
 seq:['Check the cable and the link light','Check the IP settings of the PC','Ping the default gateway','Ping an address on the internet','Look up the website name with nslookup'],
 w:'Each step depends on the one before it. When a step fails, you know that the fault is there and you can stop.'},

{i:'16d',tp:'1.6',x:1,s:'Linux laptop reaches only its own network',q:'This Linux laptop prints on 192.168.5.20, but reaches nothing outside its own network. What is missing?',
 out:`$ ip route
192.168.5.0/24 dev eth0 proto kernel
    scope link src 192.168.5.34`,
 o:[['A default route','There is no line that starts with "default via". The laptop knows only its own network, so it has no way out.',1],
 ['An IP address','The address 192.168.5.34 is there (after "src").'],
 ['A DNS server','DNS is not shown here, and a missing DNS server would still allow a ping to an outside address.'],
 ['A route to 192.168.5.20','The printer is in 192.168.5.0/24, and that route is there.']]},

{i:'17a',tp:'1.7',s:'DHCP server in another network',q:'The PCs in VLAN 30 get no address. The DHCP server 10.1.1.5 is in another network and works for other VLANs. What do you add on the router interface for VLAN 30?',
 o:[['`ip helper-address 10.1.1.5`','A DHCP Discover is a broadcast, and routers do not forward broadcasts. This command makes the router a relay that passes the request to the server.',1],
 ['`ip address dhcp`','With this, the router asks for an address for itself. It does not help the PCs.'],
 ['`default-router 10.1.1.5`','This belongs in a DHCP pool. It tells the PCs which gateway to use.'],
 ['`ip dhcp excluded-address 10.1.1.5`','This stops a router that is itself a DHCP server from giving out this address.']]},

{i:'17b',tp:'1.7',s:'Address yes, other networks no',q:'The PCs get addresses from this router and can reach each other, but no other network. What is missing in the pool?',
 out:`R1# show running-config | section dhcp
ip dhcp excluded-address 192.168.30.1 192.168.30.10
ip dhcp pool VLAN30
 network 192.168.30.0 255.255.255.0
 dns-server 10.1.1.9`,
 o:[['`default-router 192.168.30.1`','Without it, the PCs get no default gateway, so they can only talk inside their own network.',1],
 ['`network 10.1.1.0 255.255.255.0`','The network line must be the network of the PCs, and it is already right.'],
 ['`lease 8`','The lease time says how long an address is kept. It does not affect the reach.'],
 ['`ip helper-address 192.168.30.1`','The router is the server here, so no relay is needed. This command also belongs on an interface.']]},

{i:'17c',tp:'1.7',s:'The four DHCP messages',q:'Put the messages in order when a PC gets a new address.',
 seq:['Discover','Offer','Request','Acknowledge'],
 w:'The PC asks if there is a server (Discover), the server proposes an address (Offer), the PC asks for exactly that one (Request), and the server confirms it (Acknowledge). Remember it as DORA.'}
);
