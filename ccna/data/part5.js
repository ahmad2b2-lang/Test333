/* CCNA Simulator: questions for part 5, AI, and Network Operations and Management. Format: see part1.js */
BANK.push(
{i:'51a',tp:'5.1',s:'What makes AI agentic',q:'What can an agentic AI do in network operations that a simple AI chat cannot?',
 o:[['Plan several steps and use tools to reach a goal','An agent can, for example, read alarms, run show commands, compare the results and propose or make a fix.',1],
 ['Answer questions in full sentences','A simple chat does this too.'],
 ['Work without any data from the network','An agent needs data and tools even more than a chat does.'],
 ['Guarantee that its answer is right','No AI can guarantee this. The result must be checked.']]},

{i:'51b',tp:'5.1',s:'AI wants to change the core switch',q:'An AI agent finds a fault and proposes to shut down an uplink on a core switch. What is the best setup for such cases?',
 o:[['A person approves risky changes, and every step is logged','The agent saves time with the search. A person stays responsible for changes that can stop the network.',1],
 ['The agent makes every change at once, because it is faster','One wrong step on a core switch can cut off the whole company.'],
 ['The agent gets the password of the main administrator','An agent should have its own account with only the rights that it needs.'],
 ['The agent may work only when nobody is in the office','Then nobody could stop a wrong change.']]},

{i:'52a',tp:'5.2',s:'The best prompt',q:'You want an AI to help with an OSPF problem and need a result that you can paste into a ticket. Which prompt is best?',
 o:[['"You are a network engineer. Here is show ip ospf neighbor from two routers, with changed addresses. Find why they are not neighbors. Answer with the cause, the proof line and the fix, in 5 lines."','It gives a role, the data, a clear task and the form of the answer. It also contains no real addresses.',1],
 ['"OSPF is broken. Fix it."','There is no data, no goal and no form for the answer. The AI can only guess.'],
 ['"Here is our full configuration with all passwords. Tell me everything about it."','Passwords must never be in a prompt, and the task is not clear.'],
 ['"Explain OSPF in detail."','You get a general lesson, not the cause of your problem.']]},

{i:'52b',tp:'5.2',x:1,s:'Before you paste a configuration',q:'You want to paste a router configuration into a public AI tool. Which two things do you do first?',
 o:[['Remove passwords, keys and SNMP communities','Whatever you send to a public tool leaves the company. Secrets must never leave.',1],
 ['Replace real public addresses and host names with invented ones','The AI can still find the fault, and nobody can connect the text to your company.',1],
 ['Ask the AI to keep the text secret','This is only a sentence in the prompt. It does not protect anything.'],
 ['Save the configuration as a PDF first','Another file type hides nothing.'],
 ['Send it in two parts','Together, the two parts still contain everything.']]},

{i:'53a',tp:'5.3',s:'Ways to manage a network',q:'Match each description to its way of managing a network.',
 pairs:[['You log in to every switch and type the commands','Device-based'],['One system in your own data center sends the settings to all switches','Controller-based'],['You manage the devices on a website of the vendor, from anywhere','Cloud-based'],['The wanted settings are in text files with versions, and a tool applies them','Infrastructure as code']],
 w:'All four can work together. A small office can live with single devices, but with many devices the other three save time and avoid small differences.'},

{i:'53b',tp:'5.3',s:'One VLAN on 80 switches',q:'You must add the same VLAN to 80 switches. What is the main advantage of a controller compared with a login on each switch?',
 o:[['You define it once, and all switches get the same setting','It is quicker, and there are no typing mistakes on single switches.',1],
 ['The switches no longer need an IP address','The controller must reach the switches, so they need addresses.'],
 ['User traffic becomes faster','A controller manages the devices. It does not speed up the links.'],
 ['The switches work without a configuration','They still have one. It only comes from the controller.']]},

{i:'54a',tp:'5.4',s:'The switch reports by itself',q:'A port on a switch goes down. The management server must know it at once, without asking. Which SNMP message is used?',
 o:[['Trap','The device sends it by itself when something happens. An inform is the same, but with a confirmation.',1],
 ['Get','The server asks for a value. It notices the fault only when it asks the next time.'],
 ['Set','The server changes a value on the device.'],
 ['Walk','The server reads many values, one after the other.']]},

{i:'54b',tp:'5.4',s:'Safe version of SNMP',q:'Which SNMP version offers user names, a check for changed messages and encryption?',
 o:[['Version 3 with authPriv','"Auth" checks the user and the message, and "Priv" encrypts it.',1],
 ['Version 2c with a long community','The community is sent as readable text, however long it is.'],
 ['Version 1 with an access list','The access list limits who can ask, but nothing is encrypted.'],
 ['Version 3 with noAuthNoPriv','It uses a user name, but no check and no encryption.']]},

{i:'55a',tp:'5.5',s:'Read a playbook',q:'What does this Ansible playbook do?',
 out:`- hosts: access_switches
  tasks:
    - name: Add the guest VLAN
      cisco.ios.ios_vlans:
        config:
          - vlan_id: 90
            name: GUEST
        state: merged`,
 o:[['It adds VLAN 90 to all switches in the group and keeps their other VLANs','"merged" adds the new settings to the existing ones.',1],
 ['It deletes all VLANs except VLAN 90','This would be the state "overridden".'],
 ['It only shows which switches have VLAN 90','To read settings, the state would be "gathered".'],
 ['It installs a program on each switch and then adds the VLAN','Ansible needs no program on the devices.']]},

{i:'55b',tp:'5.5',x:1,s:'What Ansible needs',q:'You want to run show commands on 50 Cisco switches with Ansible. What must be on the switches?',
 o:[['SSH access and a user account','Ansible works without an agent. It logs in like a person and sends the commands.',1],
 ['The Ansible agent','There is no agent. Other tools, such as Puppet, normally use one.'],
 ['Python on every switch','For network devices, Python runs on the computer with Ansible, not on the switch.'],
 ['A copy of the playbook','The playbook stays on the computer with Ansible.']]},

{i:'56a',tp:'5.6',s:'How serious is a message',q:'Put the syslog levels in order, from the most serious to the least serious.',
 seq:['Emergency','Critical','Error','Warning','Informational','Debugging'],
 w:'The numbers are: Emergency 0, Critical 2, Error 3, Warning 4, Informational 6 and Debugging 7. Between them are Alert (1) and Notification (5). A low number is serious.'},

{i:'56b',tp:'5.6',s:'Is this message sent',q:'The router has the command `logging trap warnings`. Is this message sent to the syslog server?',
 out:`%LINEPROTO-5-UPDOWN: Line protocol on Interface
GigabitEthernet0/1, changed state to down`,
 o:[['No, because its level 5 is less serious than warnings','The number between the dashes is the level. "Warnings" is level 4, and the router sends only levels 0 to 4.',1],
 ['Yes, because an interface went down','Only the level counts, not the topic.'],
 ['Yes, because 5 is higher than 4','A higher number is less serious, so it is left out.'],
 ['No, because messages about interfaces are never sent','They are sent when the level is allowed, for example with `logging trap notifications`.']]}
);
