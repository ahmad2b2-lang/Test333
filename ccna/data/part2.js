/* CCNA Simulator: questions for part 2, Switching and Network Access. Format: see part1.js */
BANK.push(
{i:'21a',tp:'2.1',s:'VLAN 30 does not cross the trunk',q:'PCs in VLAN 30 on SW1 cannot reach PCs in VLAN 30 on SW2. VLAN 10 and VLAN 20 work. Which command on Gi1/0/1 fixes this without breaking the others?',
 out:`SW1# show interfaces trunk

Port      Mode  Encap.  Status    Native
Gi1/0/1   on    802.1q  trunking  1

Port      Vlans allowed on trunk
Gi1/0/1   10,20`,
 o:[['`switchport trunk allowed vlan add 30`','VLAN 30 is not in the allowed list. The word "add" puts it there and keeps 10 and 20.',1],
 ['`switchport trunk allowed vlan 30`','Without "add", the list is replaced. Then only VLAN 30 would work, and 10 and 20 would stop.'],
 ['`switchport trunk native vlan 30`','This only changes which VLAN is sent without a tag. VLAN 30 would still not be allowed.'],
 ['`switchport access vlan 30`','This sets the VLAN for access mode. The port is a trunk.']]},

{i:'21b',tp:'2.1',s:'LACP modes',q:'Which two mode pairs build an EtherChannel with LACP?',
 o:[['Active and active','Both sides start the negotiation, so it works.',1],
 ['Active and passive','The active side starts and the passive side answers.',1],
 ['Passive and passive','Both sides wait for the other one, so nothing happens.'],
 ['Active and on','"On" does not speak LACP at all, so the sides do not agree.'],
 ['Active and desirable','"Desirable" belongs to PAgP, the older protocol from Cisco.']]},

{i:'21c',tp:'2.1',s:'One port is not in the bundle',q:'The EtherChannel should use two ports, but only one carries traffic. What is the most likely reason?',
 out:`SW1# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        s - suspended   S - Layer2   U - in use

Group  Port-channel  Protocol  Ports
-----  ------------  --------  --------------------
1      Po1(SU)       LACP      Gi1/0/1(P) Gi1/0/2(s)`,
 o:[['The settings of Gi1/0/2 differ from Gi1/0/1','The small s means suspended. This happens when the speed, the mode or the VLANs do not match the other ports of the bundle.',1],
 ['Gi1/0/2 is shut down','A port that is down shows the flag D.'],
 ['The channel uses PAgP','The output says LACP.'],
 ['Spanning tree blocks Gi1/0/2','Spanning tree sees the bundle as one single link. It never blocks one port inside it.']]},

{i:'21d',tp:'2.1',s:'VLAN interface is down',q:'You configured interface Vlan20 on a switch as the gateway for VLAN 20. What explains this output?',
 out:`SW1# show ip interface brief
Interface  IP-Address     OK? Method Status Protocol
Vlan1      unassigned     YES unset  up     up
Vlan10     192.168.10.1   YES manual up     up
Vlan20     192.168.20.1   YES manual down   down`,
 o:[['No port that is up belongs to VLAN 20','A VLAN interface comes up only when the VLAN exists and at least one port that is up carries it.',1],
 ['The interface needs `no shutdown`','Then the status would be "administratively down".'],
 ['The command `ip routing` is missing','Without it the switch does not route, but the interface would still be up.'],
 ['192.168.20.1 is used by another device','A duplicate address gives a log message. It does not take the interface down.']]},

{i:'21e',tp:'2.1',x:1,s:'Message about the native VLAN',q:'This message appears again and again. What do you do?',
 out:`%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch
discovered on GigabitEthernet1/0/1 (1),
with SW2 GigabitEthernet1/0/1 (99).`,
 o:[['Set the same native VLAN on both ends of the trunk','SW1 uses VLAN 1 and SW2 uses VLAN 99 for frames without a tag. Both ends must use the same one.',1],
 ['Turn off CDP on both switches','The message goes away, but the fault stays.'],
 ['Add VLAN 99 to the allowed list of SW1','The allowed list is something else. The native VLAN of SW1 would still be 1.'],
 ['Change both ports to access mode in VLAN 1','Then the link would carry only one VLAN.']]},

{i:'21f',tp:'2.1',s:'IP address on a switch port',q:'You want to put an IP address directly on port Gi1/0/24 of a Layer 3 switch, for the link to a router. Which command comes first on this port?',
 o:[['`no switchport`','It turns the port from a Layer 2 port into a routed port. Then the port accepts an IP address.',1],
 ['`switchport mode trunk`','A trunk is still a Layer 2 port and cannot have an IP address.'],
 ['`ip routing`','This is a global command. It lets the switch route, but it does not change the port.'],
 ['`switchport nonegotiate`','It only stops the automatic trunk negotiation.']]},

{i:'21g',tp:'2.1',s:'Router on a stick',q:'One router port must route between VLANs over a trunk. You create Gi0/0.20 for VLAN 20. Which command must come before the IP address?',
 o:[['`encapsulation dot1q 20`','It connects the subinterface to VLAN 20. Without it, the router refuses the IP address.',1],
 ['`switchport trunk allowed vlan 20`','This is a command for a switch port, not for a router port.'],
 ['`switchport access vlan 20`','This is also a switch command, and a subinterface needs a tag.'],
 ['`vlan 20`','This creates a VLAN on a switch. The number in Gi0/0.20 does not set the VLAN either.']]},

{i:'21h',tp:'2.1',x:1,s:'Both ends dynamic auto',q:'Two switches are connected. Both ports are set to `switchport mode dynamic auto`. What is the result?',
 o:[['The link works as an access link','"Auto" only waits for the other side to ask. Both wait, so no trunk is built.',1],
 ['The link becomes a trunk','For that, one side must be "trunk" or "dynamic desirable".'],
 ['Both ports become err-disabled','A trunk that is not agreed on is not an error.'],
 ['The link becomes a trunk for VLAN 1 only','There is no such half trunk. The link is simply in access mode.']]},

{i:'22a',tp:'2.2',s:'Phone and PC on one port',q:'A PC is plugged into an IP phone, and the phone into port Gi1/0/8. The PC belongs to VLAN 10 and the phone to VLAN 110. The port already has `switchport access vlan 10`. What do you add?',
 o:[['`switchport voice vlan 110`','The phone sends its frames with the tag 110, and the PC stays without a tag in VLAN 10.',1],
 ['`switchport access vlan 110`','A port has only one access VLAN. This would move the PC to the phone VLAN.'],
 ['`switchport trunk native vlan 110`','The port is an access port, so trunk settings have no effect.'],
 ['`switchport access vlan 10,110`','The command takes only one VLAN, so the switch refuses it.']]},

{i:'22b',tp:'2.2',s:'New access point stays off',q:'You connect a new access point to Gi1/0/24. It does not start. Why?',
 out:`SW1# show power inline
Module   Available   Used      Remaining
         (Watts)     (Watts)   (Watts)
------   ---------   -------   ---------
1        370.0       355.0     15.0

Interface  Admin  Oper        Class  Max
---------  -----  ----------  -----  ----
Gi1/0/24   auto   power-deny  4      30.0`,
 o:[['The switch has too little PoE power left','The access point is class 4 and needs up to 30 W. Only 15 W are left, so the switch refuses the power.',1],
 ['PoE is turned off on the port','"Auto" means that PoE is on. Turned off, it would say "off".'],
 ['The port is in the wrong VLAN','A wrong VLAN does not stop the access point from starting.'],
 ['The access point does not support PoE','The switch recognized it as a class 4 PoE device.']]},

{i:'22c',tp:'2.2',s:'Access point without a controller',q:'A standalone access point offers three Wi-Fi names. Each one belongs to its own VLAN. How do you set the switch port?',
 o:[['As a trunk that carries the three VLANs','The access point puts the traffic of each Wi-Fi name into its VLAN with a tag. The port must accept all three tags.',1],
 ['As an access port in the VLAN of the first name','Then the other two Wi-Fi names would not work.'],
 ['As a routed port with an IP address','A routed port cannot carry VLANs to an access point.'],
 ['As an access port with a voice VLAN','That gives only two VLANs, and the second one is meant for phones.']]},

{i:'22d',tp:'2.2',x:1,s:'Access point with a controller',q:'A lightweight access point sends all client traffic through a CAPWAP tunnel to the wireless controller. It offers five Wi-Fi names. How do you normally set its switch port?',
 o:[['As an access port in the management VLAN of the access points','All client VLANs are hidden inside the tunnel. The switch sees only traffic between the access point and the controller.',1],
 ['As a trunk with all five client VLANs','This is needed when the access point itself puts traffic into VLANs, for example in standalone mode.'],
 ['As an EtherChannel with two ports','One cable is enough, and this does not answer the VLAN question.'],
 ['As a port with 802.1Q tunneling','That is for providers who carry the VLANs of customers.']]},

{i:'22e',tp:'2.2',s:'Server with two network cards',q:'A virtualization host has two network cards and speaks LACP. Both links must work as one logical link. What do you configure on both switch ports?',
 o:[['`channel-group 5 mode active`','"Active" uses LACP, so it matches the server.',1],
 ['`channel-group 5 mode on`','"On" builds the bundle without LACP. The switch would not speak the protocol that the server expects.'],
 ['`channel-group 5 mode desirable`','"Desirable" is PAgP, which only Cisco devices use.'],
 ['`switchport port-security maximum 2`','This limits the number of MAC addresses. It does not join links.']]},

{i:'23a',tp:'2.3',s:'The drawing and the real cable',q:'The network drawing says: SW1 Gi1/0/1 is connected to SW2 Gi1/0/1. What do you correct in the drawing?',
 out:`SW1# show cdp neighbors
Device ID  Local Intrfce  Holdtme  Platform  Port ID
SW2        Gig 1/0/1      152      C9300-24  Gig 1/0/24
AP-Lobby   Gig 1/0/7      131      C9120AXI  Gig 0`,
 o:[['The port on SW2 is Gi1/0/24','"Local Intrfce" is the port on SW1. "Port ID" is the port on the neighbor, so the cable ends in Gi1/0/24 of SW2.',1],
 ['The port on SW1 is Gi1/0/24','The local port of SW1 is Gi1/0/1, as in the drawing.'],
 ['SW2 is connected through AP-Lobby','AP-Lobby is another neighbor on another port.'],
 ['Nothing, the drawing is right','The port on the SW2 side is different.']]},

{i:'23b',tp:'2.3',s:'Neighbor from another vendor',q:'A firewall from another vendor is connected to your Cisco switch. You want the switch to show it as a neighbor. What do you turn on?',
 o:[['LLDP, with `lldp run`','LLDP is an open standard, so devices from different vendors understand it.',1],
 ['CDP, with `cdp run`','CDP belongs to Cisco. Most other vendors do not send it.'],
 ['SNMP traps','Traps report events to a management server. They do not find neighbors.'],
 ['Port mirroring','It copies traffic to another port for an analysis.']]},

{i:'23c',tp:'2.3',s:'IP address of the neighbor',q:'You are on SW1 and want to log in to the switch on the other end of Gi1/0/1, but you do not know its IP address. Which command shows it?',
 o:[['`show cdp neighbors detail`','The detailed form also lists the IP address and the software version of each neighbor.',1],
 ['`show cdp neighbors`','The short form shows names and ports, but no IP addresses.'],
 ['`show cdp interface`','It shows on which ports CDP runs and how often it sends.'],
 ['`show vlan brief`','It shows the VLANs and their access ports only.']]},

{i:'23d',tp:'2.3',x:1,s:'No CDP toward the provider',q:'CDP must stay on inside your network, but your provider on Gi0/1 must not see details of your router. What do you configure?',
 o:[['`no cdp enable` on Gi0/1','This stops CDP on this one interface only.',1],
 ['`no cdp run` in global mode','This stops CDP on the whole router, also inside your network.'],
 ['`no lldp transmit` on Gi0/1','This is for LLDP. CDP would go on.'],
 ['`shutdown` on Gi0/1','This also cuts your internet connection.']]},

{i:'24a',tp:'2.4',s:'Find a PC by its MAC address',q:'You look for the PC with the MAC address 0050.7966.6803. Gi1/0/1 is the trunk to SW2. Where is the PC?',
 out:`SW1# show mac address-table
Vlan  Mac Address     Type     Ports
----  --------------  -------  --------
10    0050.7966.6801  DYNAMIC  Gi1/0/3
10    0050.7966.6802  DYNAMIC  Gi1/0/1
10    0050.7966.6803  DYNAMIC  Gi1/0/1
20    0050.7966.6804  DYNAMIC  Gi1/0/1`,
 o:[['Behind SW2, so you continue the search there','SW1 learned the address on the trunk. The PC is on SW2 or on a switch behind it.',1],
 ['Directly on port Gi1/0/1 of SW1','Gi1/0/1 goes to SW2. Several addresses on one port also point to another switch.'],
 ['On port Gi1/0/3 of SW1','That port belongs to the address that ends in 6801.'],
 ['In VLAN 20','The table shows VLAN 10 for this address.']]},

{i:'24b',tp:'2.4',s:'Traceroute stops',q:'A PC with the gateway 192.168.1.1 cannot reach the server 10.40.0.10. What does this output tell you?',
 out:`C:\\> tracert 10.40.0.10

  1    <1 ms    <1 ms    <1 ms  192.168.1.1
  2     3 ms     2 ms     3 ms  10.0.0.2
  3     *        *        *     Request timed out.
  4     *        *        *     Request timed out.`,
 o:[['Packets reach 10.0.0.2, so you continue to search from there','The first two routers answer. The fault is at 10.0.0.2 or behind it, or on the way back.',1],
 ['The PC has the wrong default gateway','The gateway answers as the first step.'],
 ['The DNS server does not work','An IP address was used, so DNS plays no part.'],
 ['The server is certainly turned off','You cannot know this. A missing route or a filter looks the same.']]},

{i:'24c',tp:'2.4',s:'Ping from the right side',q:'R1 can ping the server 10.9.9.9, but the PCs in 192.168.10.0/24 behind Gi0/1 of R1 cannot. Which command on R1 tests the path like a PC would?',
 o:[['`ping 10.9.9.9 source GigabitEthernet0/1`','The ping now comes from the address of Gi0/1. If it fails, the other side has no route back to 192.168.10.0/24.',1],
 ['`ping 10.9.9.9 repeat 1000`','It sends more packets, but still from the outgoing interface.'],
 ['`ping 192.168.10.1`','This is the address of R1 itself.'],
 ['`ping 10.9.9.9 size 1500`','This tests large packets, not the way back.']]},

{i:'24d',tp:'2.4',s:'Port is err-disabled',q:'Someone plugged a wrong device into Gi1/0/7. You removed it and connected the right PC, but the port stays down. How do you bring it back?',
 out:`%PM-4-ERR_DISABLE: psecure-violation error detected on
Gi1/0/7, putting Gi1/0/7 in err-disable state

SW1# show interfaces gi1/0/7 status
Port      Name  Status        Vlan  Duplex  Speed
Gi1/0/7         err-disabled  10    auto    auto`,
 o:[['Enter `shutdown` and then `no shutdown` on the port','An err-disabled port waits until you reset it like this, or until automatic recovery does it, if you turned that on.',1],
 ['Enter only `no shutdown` on the port','The port was not shut down by hand, so this alone changes nothing.'],
 ['Unplug the cable for 30 seconds','The state stays, whatever is plugged in.'],
 ['Move the port to VLAN 1','The VLAN has nothing to do with this state.']]},

{i:'24e',tp:'2.4',s:'Characters in a Cisco ping',q:'Match each character in the output of `ping` on a Cisco device to its meaning.',
 pairs:[['A reply came back','!'],['No reply came in time','. (dot)'],['A router reported that the target cannot be reached','U']],
 w:'`!` is good. A dot tells you only that nothing came back. `U` is more helpful, because some router on the way has no route or a filter and says so.'},

{i:'24f',tp:'2.4',x:1,s:'What the packet capture shows',q:'The PC 192.168.10.25 cannot reach a server in another network. Its default gateway is 192.168.10.1. What does this capture on the PC show?',
 out:`1  0.000  ARP  Who has 192.168.10.1?
              Tell 192.168.10.25
2  1.002  ARP  Who has 192.168.10.1?
              Tell 192.168.10.25
3  2.004  ARP  Who has 192.168.10.1?
              Tell 192.168.10.25`,
 o:[['The default gateway does not answer','The PC needs the MAC address of its gateway before it can send anything outside. It asks three times and gets no answer.',1],
 ['The server refuses the connection','No packet to the server was sent yet.'],
 ['The DNS lookup fails','There is no DNS packet in the capture.'],
 ['The PC has no IP address','The PC asks with its own address 192.168.10.25.']]},

{i:'25a',tp:'2.5',s:'Who becomes the root bridge',q:'Three switches run Rapid PVST+. Which one becomes the root bridge for VLAN 10?',
 out:`Switch  Priority (VLAN 10)  MAC address
------  ------------------  --------------
SW1     32778               00a1.1111.1111
SW2     32778               0009.2222.2222
SW3     36874               0001.3333.3333`,
 o:[['SW2','The lowest priority wins, so SW3 is out. SW1 and SW2 have the same priority, and SW2 has the lower MAC address.',1],
 ['SW1','It has the same priority as SW2, but a higher MAC address.'],
 ['SW3','It has the lowest MAC address, but the priority is compared first, and 36874 is the highest.'],
 ['There is no root bridge until you configure one','The switches always choose one by themselves.']]},

{i:'25b',tp:'2.5',s:'Make a switch the root bridge',q:'SW1 must become the root bridge for VLAN 10. Which command does this?',
 o:[['`spanning-tree vlan 10 root primary`','It sets a priority that is low enough to win the election.',1],
 ['`spanning-tree vlan 10 priority 61440`','61440 is the highest priority number. The lowest number wins, so SW1 would lose.'],
 ['`spanning-tree vlan 10 root secondary`','This prepares SW1 to take over when the first root bridge fails.'],
 ['`spanning-tree portfast default`','This is for ports with end devices. It does not affect the election.']]},

{i:'25c',tp:'2.5',s:'Port roles',q:'Match each port role in Rapid PVST+ to its meaning.',
 pairs:[['The best way of this switch to the root bridge','Root port'],['Forwards traffic for one cable segment','Designated port'],['Ready to replace the root port if it fails','Alternate port'],['A second port of the same switch on the same segment','Backup port']],
 w:'Every switch except the root bridge has exactly one root port. Alternate and backup ports are blocked and wait. Backup ports are rare today, because they need a shared segment such as a hub.'},

{i:'25d',tp:'2.5',s:'Port states',q:'Put the port states of Rapid PVST+ in order, from the start until the port carries user traffic.',
 seq:['Discarding','Learning','Forwarding'],
 w:'In discarding, no user traffic passes. In learning, the switch fills its MAC address table but still forwards nothing. The old standard had five states, and Rapid PVST+ has these three.'},

{i:'25e',tp:'2.5',s:'Features on a switch port',q:'Match each feature to what it does on a switch port.',
 pairs:[['Shuts the port down as soon as a BPDU arrives','BPDU guard'],['Goes to forwarding at once, for a port with an end device','PortFast'],['Blocks the port if the neighbor tries to become the root bridge','Root guard'],['Blocks the port when expected BPDUs stop arriving','Loop guard']],
 w:'PortFast and BPDU guard belong together on ports for PCs. Root guard protects your choice of the root bridge. Loop guard protects against a link that fails in only one direction.'},

{i:'25f',tp:'2.5',s:'Message from spanning tree',q:'This message appears for a port in a meeting room. What happened?',
 out:`%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port
Gi1/0/9 with BPDU Guard enabled. Disabling port.
%PM-4-ERR_DISABLE: bpduguard error detected on
Gi1/0/9, putting Gi1/0/9 in err-disable state`,
 o:[['Someone connected a switch to the port','Only switches send BPDUs. BPDU guard shut the port down to prevent a loop.',1],
 ['A PC with a wrong IP address was connected','PCs do not send BPDUs, whatever their address is.'],
 ['The cable is damaged','A bad cable causes errors, but no BPDUs.'],
 ['Too many MAC addresses were seen','That would be port security, and the message would say psecure-violation.']]},

{i:'25g',tp:'2.5',x:1,s:'Which port is the root port',q:'SW1 is the root bridge. The drawing shows the spanning tree cost of each link. Which port of SW3 becomes its root port?',
 draw:{h:230,l:[['SW1','SW2'],['SW2','SW3'],['SW1','SW3']],n:[['SW1',60,50],['SW2',280,50],['SW3',170,180]],t:[[60,18,'Root bridge',1],[170,40,'Cost 4'],[250,125,'Cost 4'],[92,125,'Cost 19'],[128,158,'Gi0/1'],[218,158,'Gi0/2']]},
 o:[['Gi0/2, toward SW2','The way through SW2 costs 4 + 4 = 8. The direct link costs 19. The lowest total cost wins.',1],
 ['Gi0/1, toward SW1','It is the direct way, but its cost is 19. Spanning tree compares the cost, not the number of switches.'],
 ['Both ports','A switch has only one root port for each VLAN.'],
 ['Neither, because SW3 is the last switch','Every switch except the root bridge has a root port.']]}
);
