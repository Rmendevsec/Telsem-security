import React, { useState } from 'react';
import './Learn.css';

const LearnPage = () => {
    const [activeConcept, setActiveConcept] = useState(1);
    const [language, setLanguage] = useState('en'); // 'en' for English, 'am' for Amharic

    const translations = {
        en: {
            header: {
                title: "Cybersecurity Fundamentals",
                subtitle: "Essential concepts and practices to understand digital security and protect against cyber threats"
            },
            quickGuide: {
                title: "Essential Security Practices"
            },
            concepts: {
                whatIsCybersecurity: {
                    title: "What is Cybersecurity?",
                    summary: "Cybersecurity is the practice of protecting systems, networks, and programs from digital attacks.",
                    description: "These cyberattacks are usually aimed at accessing, changing, or destroying sensitive information; extorting money from users; or interrupting normal business processes.",
                    keyPoints: [
                        "Protects against unauthorized access to data and systems",
                        "Prevents disruption of services and operations",
                        "Safeguards digital assets and information",
                        "Maintains privacy and confidentiality"
                    ]
                },
                commonThreats: {
                    title: "Common Threats",
                    summary: "Understanding the most frequent types of cyber threats and attacks.",
                    description: "Cyber threats come in various forms, each with different objectives and methods of attack.",
                    keyPoints: [
                        "Malware: Malicious software like viruses, worms, and ransomware",
                        "Phishing: Fraudulent attempts to obtain sensitive information",
                        "DDoS Attacks: Overwhelming systems with traffic to disrupt service",
                        "Social Engineering: Manipulating people to reveal confidential information",
                        "Insider Threats: Attacks from within an organization"
                    ]
                },
                malwareTypes: {
                    title: "Malware Types",
                    summary: "Different forms of malicious software and how they work.",
                    description: "Malware is any software intentionally designed to cause damage to a computer, server, client, or computer network.",
                    keyPoints: [
                        "Viruses: Self-replicating programs that infect other files",
                        "Worms: Spread across networks without user interaction",
                        "Trojans: Disguised as legitimate software",
                        "Ransomware: Encrypts files and demands payment",
                        "Spyware: Secretly monitors user activity"
                    ]
                },
                networkSecurity: {
                    title: "Network Security",
                    summary: "Protecting network infrastructure and data in transit.",
                    description: "Network security involves implementing measures to protect the usability, reliability, integrity, and safety of network and data.",
                    keyPoints: [
                        "Firewalls: Control incoming and outgoing network traffic",
                        "VPNs: Secure remote access to networks",
                        "Intrusion Detection Systems: Monitor for suspicious activity",
                        "Network Segmentation: Isolate critical systems",
                        "Encryption: Protect data in transit"
                    ]
                },
                passwordSecurity: {
                    title: "Password Security",
                    summary: "Creating and managing strong, secure passwords.",
                    description: "Passwords are the first line of defense against unauthorized access to your accounts and data.",
                    keyPoints: [
                        "Use long, complex passwords (12+ characters)",
                        "Avoid common words and personal information",
                        "Use unique passwords for different accounts",
                        "Enable two-factor authentication when available",
                        "Use a password manager to store credentials securely"
                    ]
                },
                socialEngineering: {
                    title: "Social Engineering",
                    summary: "Psychological manipulation to trick people into revealing information.",
                    description: "Social engineering attacks exploit human psychology rather than technical hacking techniques.",
                    keyPoints: [
                        "Phishing: Fake emails pretending to be from legitimate sources",
                        "Pretexting: Creating false scenarios to obtain information",
                        "Baiting: Offering something enticing to deliver malware",
                        "Quid pro quo: Offering a benefit in exchange for information",
                        "Tailgating: Following authorized personnel into restricted areas"
                    ]
                },
                encryptionBasics: {
                    title: "Encryption Basics",
                    summary: "How encryption protects data and communications.",
                    description: "Encryption converts data into a coded format that can only be read with the correct decryption key.",
                    keyPoints: [
                        "Symmetric Encryption: Same key for encryption and decryption",
                        "Asymmetric Encryption: Public and private key pairs",
                        "HTTPS: Encrypted web browsing",
                        "End-to-End Encryption: Messages encrypted between sender and receiver",
                        "Data at Rest: Encrypting stored data on devices"
                    ]
                },
                incidentResponse: {
                    title: "Incident Response",
                    summary: "How to respond when a security breach occurs.",
                    description: "Having a plan to detect, respond to, and recover from security incidents is crucial for minimizing damage.",
                    keyPoints: [
                        "Preparation: Develop incident response plans and teams",
                        "Detection: Identify potential security incidents",
                        "Containment: Limit the damage and isolate affected systems",
                        "Eradication: Remove the threat from the environment",
                        "Recovery: Restore systems and operations",
                        "Lessons Learned: Improve security based on the incident"
                    ]
                },
                // NEW CONCEPTS
                webSecurity: {
                    title: "Web Application Security",
                    summary: "Protecting websites and web applications from various attacks.",
                    description: "Web application security focuses on securing websites and online services against different security threats that exploit vulnerabilities in application code.",
                    keyPoints: [
                        "SQL Injection: Injecting malicious SQL queries through user input",
                        "Cross-Site Scripting (XSS): Injecting client-side scripts into web pages",
                        "Cross-Site Request Forgery (CSRF): Forcing users to execute unwanted actions",
                        "Security Misconfigurations: Improper security settings",
                        "Broken Authentication: Weak session management and credential handling"
                    ]
                },
                mobileSecurity: {
                    title: "Mobile Security",
                    summary: "Securing mobile devices and applications from threats.",
                    description: "Mobile security involves protecting both personal and business information stored on and transmitted from smartphones, tablets, and other mobile devices.",
                    keyPoints: [
                        "App Sandboxing: Isolating applications from each other",
                        "Secure Data Storage: Encrypting sensitive data on devices",
                        "Network Security: Using VPNs and secure connections",
                        "App Permissions: Managing what data apps can access",
                        "Device Encryption: Protecting data if device is lost or stolen"
                    ]
                },
                cloudSecurity: {
                    title: "Cloud Security",
                    summary: "Security measures for cloud computing environments.",
                    description: "Cloud security consists of technologies, policies, and controls deployed to protect data, applications, and infrastructure associated with cloud computing.",
                    keyPoints: [
                        "Shared Responsibility Model: Security divided between provider and customer",
                        "Identity and Access Management (IAM): Controlling user permissions",
                        "Data Encryption: Protecting data in transit and at rest",
                        "Security Monitoring: Continuous monitoring for threats",
                        "Compliance: Meeting regulatory requirements in the cloud"
                    ]
                },
                iotSecurity: {
                    title: "IoT Security",
                    summary: "Securing Internet of Things devices and networks.",
                    description: "IoT security involves protecting connected devices and networks in the Internet of Things ecosystem from cyber threats.",
                    keyPoints: [
                        "Device Authentication: Ensuring only authorized devices can connect",
                        "Network Security: Securing communication between devices",
                        "Firmware Updates: Keeping device software current",
                        "Data Privacy: Protecting sensitive information collected by devices",
                        "Physical Security: Preventing tampering with devices"
                    ]
                },
                cryptography: {
                    title: "Cryptography Fundamentals",
                    summary: "The science of secure communication in the presence of adversaries.",
                    description: "Cryptography provides techniques for secure communication, including encryption, digital signatures, and hash functions.",
                    keyPoints: [
                        "Symmetric Cryptography: Single key for encryption and decryption",
                        "Asymmetric Cryptography: Public-private key pairs",
                        "Hash Functions: Creating unique digital fingerprints of data",
                        "Digital Signatures: Verifying authenticity and integrity",
                        "Cryptographic Protocols: SSL/TLS for secure web browsing"
                    ]
                },
                riskManagement: {
                    title: "Risk Management",
                    summary: "Identifying and mitigating security risks systematically.",
                    description: "Risk management involves identifying, assessing, and prioritizing risks followed by coordinated application of resources to minimize or control probability of unfortunate events.",
                    keyPoints: [
                        "Risk Assessment: Identifying potential threats and vulnerabilities",
                        "Risk Analysis: Evaluating potential impact of risks",
                        "Risk Treatment: Implementing security controls",
                        "Risk Monitoring: Continuous assessment of risk landscape",
                        "Business Continuity: Ensuring operations during incidents"
                    ]
                },
                compliance: {
                    title: "Security Compliance",
                    summary: "Meeting legal and regulatory security requirements.",
                    description: "Security compliance involves adhering to standards and regulations designed to protect data and ensure privacy.",
                    keyPoints: [
                        "GDPR: General Data Protection Regulation for EU citizens",
                        "HIPAA: Health Insurance Portability and Accountability Act",
                        "PCI DSS: Payment Card Industry Data Security Standard",
                        "SOX: Sarbanes-Oxley Act for financial reporting",
                        "NIST Framework: Cybersecurity framework for organizations"
                    ]
                },
                ethicalHacking: {
                    title: "Ethical Hacking",
                    summary: "Authorized penetration testing to improve security.",
                    description: "Ethical hacking involves security professionals attempting to bypass system security to identify potential vulnerabilities that malicious hackers could exploit.",
                    keyPoints: [
                        "Penetration Testing: Simulating real-world attacks",
                        "Vulnerability Assessment: Identifying security weaknesses",
                        "Security Auditing: Comprehensive security reviews",
                        "Red Team Exercises: Simulating adversary attacks",
                        "Bug Bounty Programs: Rewarding security researchers"
                    ]
                }
            },
            quickGuideItems: [
                {
                    icon: "🔑",
                    title: "Strong Passwords",
                    description: "Use unique, complex passwords for each account and enable 2FA"
                },
                {
                    icon: "📧",
                    title: "Email Safety",
                    description: "Verify sender addresses and don't click suspicious links"
                },
                {
                    icon: "🔄",
                    title: "Regular Updates",
                    description: "Keep software and systems updated with latest security patches"
                },
                {
                    icon: "💾",
                    title: "Data Backup",
                    description: "Regularly backup important data to secure locations"
                },
                {
                    icon: "🔍",
                    title: "Monitor Accounts",
                    description: "Regularly check account activity for suspicious behavior"
                },
                {
                    icon: "📱",
                    title: "Mobile Security",
                    description: "Use device encryption and install security updates promptly"
                }
            ]
        },
        am: {
            header: {
                title: "የሳይበር ጥበቃ መሰረታዊ ነገሮች",
                subtitle: "የዲጂታል ጥበቃን ለመረዳት እና ከሳይበር አደጋዎች ለመጠበቅ አስፈላጊ ጽንሰ ሀሳቦች እና ልምዶች"
            },
            quickGuide: {
                title: "አስፈላጊ የጥበቃ ልምዶች"
            },
            concepts: {
                whatIsCybersecurity: {
                    title: "የሳይበር ጥበቃ ምንድን ነው?",
                    summary: "የሳይበር ጥበቃ ስርዓቶችን፣ ኔትዎርኮችን እና ፕሮግራሞችን ከዲጂታል ጥቃቶች ለመጠበቅ የሚደረግ ልምድ ነው።",
                    description: "እነዚህ የሳይበር ጥቃቶች ብዙውን ጊዜ ሚስጥራዊ መረጃን ለማግኘት፣ ለመቀየር ወይም ለመጥፋት፤ ከተጠቃሚዎች ገንዘብ ለመጠየቅ፤ ወይም መደበኛ የንግድ ሂደቶችን ለማቋረጥ ያለመ ናቸው።",
                    keyPoints: [
                        "ከማያሻማ መዳረሻ የውሂብ እና ስርዓቶችን ይጠብቃል",
                        "አገልግሎቶችን እና ክወናዎችን ከማቋረጥ ይከላከላል",
                        "የዲጂታል ንብረቶችን እና መረጃን ይጠብቃል",
                        "ግላዊነትን እና ሚስጥራዊነትን ይጠብቃል"
                    ]
                },
                commonThreats: {
                    title: "ተለምዶ ያሉ አደጋዎች",
                    summary: "በብዛት የሚገኙትን የሳይበር አደጋዎች እና ጥቃቶች አይነት መረዳት።",
                    description: "የሳይበር አደጋዎች በተለያዩ ቅርጾች ይመጣሉ፣ እያንዳንዳቸው የተለያዩ ዓላማዎች እና የጥቃት ዘዴዎች አሏቸው።",
                    keyPoints: [
                        "ማልዌር፡ እንክብካቤ የሌላቸው ሶፍትዌሮች እንደ ቫይረሶች፣ ትሎች እና ሬንሰምዌር",
                        "ፊሺንግ፡ ሚስጥራዊ መረጃ ለማግኘት የሚደረጉ ማታለያ ሙከራዎች",
                        "ዲዲኦኤስ ጥቃቶች፡ ስርዓቶችን በትራፊክ መጨናነቅ አገልግሎት ለማቋረጥ",
                        "ማህበራዊ ምህንድስና፡ ሰዎችን ማታለል ሚስጥራዊ መረጃ ለማሳወቅ",
                        "ውስጣዊ አደጋዎች፡ ከድርጅት ውስጥ የሚመጡ ጥቃቶች"
                    ]
                },
                webSecurity: {
                    title: "የድር መተግበሪያ ጥበቃ",
                    summary: "ድር ጣቢያዎችን እና የድር መተግበሪያዎችን ከተለያዩ ጥቃቶች መጠበቅ።",
                    description: "የድር መተግበሪያ ጥበቃ የድር ጣቢያዎችን እና የመስመር ላይ አገልግሎቶችን ከተለያዩ የጥበቃ አደጋዎች ለመጠበቅ በመተግበሪያ ኮድ ውስጥ ባሉ ደካማ ነጥቦች ላይ ያተኮረ ነው።",
                    keyPoints: [
                        "ኤስቲኤል ኢንጀክሽን፡ በተጠቃሚ ግብዓት በኩል እንክብካቤ የሌላቸው ኤስቲኤል ጥያቄዎችን መግባት",
                        "ክሮስ-ሳይት ስክሪፕቲንግ (ኤክስኤስኤስ)፡ የመጠቀሚያ ጎን ስክሪፕቶችን ወደ ድር ገጾች መግባት",
                        "ክሮስ-ሳይት ሬክወስት ፎርጀሪ (ሲኤስአርኤፍ)፡ ተጠቃሚዎችን ያልተፈለጉ ተግባራትን እንዲያከናውኑ ማስገደድ",
                        "የጥበቃ ትክክል ያልሆኑ ማሰናጃዎች፡ ትክክል ያልሆኑ የጥበቃ ማሰናጃዎች",
                        "የተሳሳተ የተጠቃሚ ማረጋገጫ፡ ደካማ የስራ ክፍለ ጊዜ አስተዳደር እና የደም ማረጋገጫ ማስተዳደር"
                    ]
                },
                mobileSecurity: {
                    title: "የሞባይል ጥበቃ",
                    summary: "ሞባይል መሣሪያዎችን እና መተግበሪያዎችን ከአደጋዎች መጠበቅ።",
                    description: "የሞባይል ጥበቃ በስማርትፎኖች፣ ታብሌቶች እና ሌሎች ሞባይል መሣሪያዎች ላይ ከሚከማቹ እና ከሚላኩ የግል እና የንግድ መረጃዎች መጠበቅን ያካትታል።",
                    keyPoints: [
                        "የመተግበሪያ ሳንድቦክሲንግ፡ መተግበሪያዎችን ከእርስ በርስ መለየት",
                        "ደህንነታማ የውሂብ ማከማቻ፡ ሚስጥራዊ ውሂብን በመሣሪያዎች ላይ ማመስጠር",
                        "የኔትዎርክ ጥበቃ፡ ቪፒኤን እና ደህንነታማ ግንኙነቶችን መጠቀም",
                        "የመተግበሪያ ፈቃዶች፡ መተግበሪያዎች ምን ውሂብ እንደሚደርሳቸው ማስተዳደር",
                        "የመሣሪያ ማመስጠር፡ መሣሪያ ቢጠፋ ወይም ቢሰረቅ ውሂብን መጠበቅ"
                    ]
                },
                cryptography: {
                    title: "የማመስጠር መሰረታዊ ነገሮች",
                    summary: "በጠላቶች ፊት ደህንነታማ ግንኙነት ሳይንስ።",
                    description: "ማመስጠር ደህንነታማ ግንኙነት ቴክኒኮችን ይሰጣል፣ እንደ ማመስጠር፣ ዲጂታል ፊርማዎች እና ሃሽ ተግባራት።",
                    keyPoints: [
                        "ሲሜትሪክ ማመስጠር፡ ለማመስጠር እና ለመፍታት አንድ ቁልፍ",
                        "አሲሜትሪክ ማመስጠር፡ የህዝብ-ግላዊ ቁልፍ ጥንዶች",
                        "ሃሽ ተግባራት፡ ለውሂብ ልዩ ዲጂታል አሻራ መፍጠር",
                        "ዲጂታል ፊርማዎች፡ እውነተኝነት እና ንጹህነት ማረጋገጥ",
                        "የማመስጠር ፕሮቶኮሎች፡ ደህንነታማ የድር ማሰስ ለኤስኤስኤል/ቲኤልኤስ"
                    ]
                },
                riskManagement: {
                    title: "አደጋ አስተዳደር",
                    summary: "የጥበቃ አደጋዎችን በስርዓት መለየት እና መቀነስ።",
                    description: "አደጋ አስተዳደር አደጋዎችን መለየት፣ መገምገም እና ቅድሚያ መስጠት እንዲሁም ያልተፈለጉ ክስተቶችን እድል ለመቀነስ ወይም ለመቆጣጠር የሚውሉ ሀብቶችን በተቀናጀ መጠቀምን ያካትታል።",
                    keyPoints: [
                        "የአደጋ ግምገማ፡ ሊከሰቱ የሚችሉ አደጋዎችን እና ደካማ ነጥቦችን መለየት",
                        "የአደጋ ትንተና፡ የአደጋዎችን ሊከሰት የሚችል ተጽዕኖ መገምገም",
                        "የአደጋ ሕክምና፡ የጥበቃ መቆጣጠሪያዎችን መተግበር",
                        "የአደጋ መከታተያ፡ የአደጋ ሁኔታን ቀጣይነት ያለው ግምገማ",
                        "የንግድ ቀጣይነት፡ በክስተቶች ጊዜ ክወናዎችን ማረጋገጥ"
                    ]
                }
            },
            quickGuideItems: [
                {
                    icon: "🔑",
                    title: "ጠንካራ የይለፍ ቃላት",
                    description: "ለእያንዳንዱ መለያ ልዩ እና ውስብስብ የይለፍ ቃላትን ይጠቀሙ እና 2ኤፍኤ ያንቁ"
                },
                {
                    icon: "📧",
                    title: "የኢሜል ደህንነት",
                    description: "የላኪ አድራሻዎችን ያረጋግጡ እና አጠራጣሪ አገናኞችን አይጫኑ"
                },
                {
                    icon: "🔄",
                    title: "መደበኛ ማዘመኛዎች",
                    description: "ሶፍትዌር እና ስርዓቶችን ከዘመናዊ የጥበቃ እገዳዎች ጋር ያዘምኑ"
                },
                {
                    icon: "💾",
                    title: "የውሂብ ድጋፍ",
                    description: "አስፈላጊ ውሂብን በደህንነታማ ቦታዎች ላይ በየጊዜው ይደግፉ"
                },
                {
                    icon: "🔍",
                    title: "መለያዎችን ይከታተሉ",
                    description: "ለአጠራጣሪ ባህሪ መለያ እንቅስቃሴዎችን በየጊዜው ይፈትሹ"
                },
                {
                    icon: "📱",
                    title: "የሞባይል ጥበቃ",
                    description: "የመሣሪያ ማመስጠርን ይጠቀሙ እና የጥበቃ ማዘመኛዎችን ወዲያውኑ ይጫኑ"
                }
            ]
        }
    };

    const t = translations[language];

    const cybersecurityConcepts = [
        { id: 1, icon: "🛡️", ...t.concepts.whatIsCybersecurity },
        { id: 2, icon: "⚠️", ...t.concepts.commonThreats },
        { id: 3, icon: "🦠", ...t.concepts.malwareTypes },
        { id: 4, icon: "🌐", ...t.concepts.networkSecurity },
        { id: 5, icon: "🔐", ...t.concepts.passwordSecurity },
        { id: 6, icon: "🎭", ...t.concepts.socialEngineering },
        { id: 7, icon: "🔒", ...t.concepts.encryptionBasics },
        { id: 8, icon: "🚨", ...t.concepts.incidentResponse },
        { id: 9, icon: "🌍", ...t.concepts.webSecurity },
        { id: 10, icon: "📱", ...t.concepts.mobileSecurity },
        { id: 11, icon: "🔐", ...t.concepts.cryptography },
        { id: 12, icon: "⚖️", ...t.concepts.riskManagement }
    ];

    return (
        <div className="learn-container">
            <div className="container">
                {/* Language Toggle */}
                <div className="language-toggle">
                    <button 
                        className={`lang-btn ${language === 'en' ? 'active' : ''}`}
                        onClick={() => setLanguage('en')}
                    >
                        English
                    </button>
                    <button 
                        className={`lang-btn ${language === 'am' ? 'active' : ''}`}
                        onClick={() => setLanguage('am')}
                    >
                        አማርኛ
                    </button>
                </div>

                {/* Header */}
                <div className="learn-header">
                    <h1>{t.header.title}</h1>
                    <p>{t.header.subtitle}</p>
                </div>

                {/* Concepts Grid */}
                <div className="concepts-grid">
                    {cybersecurityConcepts.map(concept => (
                        <div 
                            key={concept.id}
                            className={`concept-card ${activeConcept === concept.id ? 'active' : ''}`}
                            onClick={() => setActiveConcept(concept.id)}
                        >
                            <div className="concept-header">
                                <div className="concept-icon">
                                    {concept.icon}
                                </div>
                                <h3>{concept.title}</h3>
                            </div>
                            <p className="concept-summary">{concept.summary}</p>
                            
                            {activeConcept === concept.id && (
                                <div className="concept-details">
                                    <h4>{language === 'en' ? 'Detailed Explanation' : 'ዝርዝር ማብራሪያ'}</h4>
                                    <p>{concept.description}</p>
                                    
                                    <h4>{language === 'en' ? 'Key Points:' : 'ዋና ዋና ነጥቦች፡'}</h4>
                                    <ul>
                                        {concept.keyPoints.map((point, index) => (
                                            <li key={index}>{point}</li>
                                        ))}
                                    </ul>
                                    
                                    <a href="#" className="learn-more">
                                        {language === 'en' ? 'Learn More' : 'ተጨማሪ ይማሩ'}
                                    </a>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Quick Guide */}
                <div className="quick-guide">
                    <h2>{t.quickGuide.title}</h2>
                    <div className="guide-grid">
                        {t.quickGuideItems.map((guide, index) => (
                            <div key={index} className="guide-item">
                                <span className="guide-icon">{guide.icon}</span>
                                <h4>{guide.title}</h4>
                                <p>{guide.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LearnPage;