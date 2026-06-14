from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from apps.reports.models import CorpusDocument

class Command(BaseCommand):
    help = 'Seeds the database with test users and reference comparison documents'

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING("Starting database seeding process..."))

        # 1. Create Test Users
        # Standard Student User
        student_email = "student@detector.com"
        if not User.objects.filter(email=student_email).exists():
            student = User.objects.create_user(
                username=student_email,
                email=student_email,
                password="student123",
                first_name="Jane",
                last_name="Doe"
            )
            self.stdout.write(self.style.SUCCESS(f"Created student account: {student_email} (Password: student123)"))
        else:
            self.stdout.write(self.style.WARNING(f"Student account {student_email} already exists."))

        # Admin Superuser
        admin_email = "admin@detector.com"
        if not User.objects.filter(email=admin_email).exists():
            admin = User.objects.create_superuser(
                username=admin_email,
                email=admin_email,
                password="admin123",
                first_name="Admin",
                last_name="User"
            )
            self.stdout.write(self.style.SUCCESS(f"Created admin account: {admin_email} (Password: admin123)"))
        else:
            self.stdout.write(self.style.WARNING(f"Admin account {admin_email} already exists."))

        # 2. Seed Reference Corpus Documents
        documents = [
            {
                "title": "The Impact of Artificial Intelligence on Modern Society",
                "content": (
                    "Artificial Intelligence (AI) has emerged as one of the most transformative technologies of the "
                    "twenty-first century. Machine learning and deep learning algorithms now power everything from autonomous "
                    "vehicles to complex financial trading systems. Large Language Models (LLMs) like ChatGPT have "
                    "revolutionized natural language processing, enabling machines to generate human-like text, write code, "
                    "and engage in reasoning tasks. In healthcare, AI is being deployed to analyze medical imaging, predict "
                    "patient outcomes, and accelerate drug discovery processes. However, the rapid expansion of AI also raises "
                    "significant ethical concerns. Issues surrounding data privacy, algorithmic bias, job displacement, and the "
                    "proliferation of deepfakes require careful regulation. As automation replaces routine tasks, society must "
                    "adapt through educational reforms and job retraining programs. Ultimately, the future of AI depends on "
                    "aligning machine intelligence with human values, ensuring that technological progress benefits humanity as a whole."
                )
            },
            {
                "title": "Climate Change and Global Environmental Policies",
                "content": (
                    "Climate change represents an existential threat to global ecosystems and human civilization. The burning "
                    "of fossil fuels has significantly increased concentrations of carbon dioxide and other greenhouse gases in the "
                    "atmosphere, trapping heat and causing global temperatures to rise. This warming trend has led to glacier melt, "
                    "rising sea levels, and a higher frequency of extreme weather events such as droughts, floods, and hurricanes. "
                    "International environmental policies, starting with the Kyoto Protocol and continuing through the Paris Agreement, "
                    "aim to limit global warming to well below two degrees Celsius. Achieving this target requires a global shift "
                    "towards renewable energy sources, including solar energy, wind energy, and hydroelectric power. In addition, "
                    "countries must implement conservation programs to halt deforestation and protect biodiversity. Carbon pricing, "
                    "green subsidies, and strict emission targets are key economic tools to drive transition. Individual actions, "
                    "such as reducing energy consumption and adopting plant-based diets, also play a crucial role in lowering carbon footprints."
                )
            },
            {
                "title": "Introduction to Modern Web Development using React.js",
                "content": (
                    "React.js has become the most popular JavaScript library for building interactive user interfaces on the web. "
                    "Developed and maintained by Meta (formerly Facebook), React introduces a component-based architecture that allows "
                    "developers to build reusable UI elements. One of the core features of React is the Virtual DOM, which optimizes "
                    "rendering performance by only updating parts of the webpage that have changed instead of reloading the entire screen. "
                    "React uses JSX, a syntax extension that allows writing HTML elements directly within JavaScript code. State management "
                    "is handled locally within components using React Hooks, such as useState and useEffect, which manage reactive variables "
                    "and side effects. For complex applications, state can be managed globally using external libraries like Redux or "
                    "Zustand. Responsive layouts are styling systems that adapt fluidly across devices. By combining React with Tailwind CSS "
                    "or custom styling variables, web developers can build stunning, fast, and accessible single-page applications (SPAs)."
                )
            },
            {
                "title": "History of Computing and the Digital Revolution",
                "content": (
                    "The history of computing is a journey of innovation that transformed human society from mechanical engines to the digital age. "
                    "Early foundations were laid by Charles Babbage, who designed the Analytical Engine, and Ada Lovelace, who wrote the "
                    "first algorithm for it. In the mid-twentieth century, Alan Turing defined the mathematical concepts of computing with the "
                    "Turing Machine, providing the theoretical basis for modern computers. The development of ENIAC, the first programmable "
                    "electronic computer, marked the start of the digital revolution. The invention of the transistor at Bell Labs replaced "
                    "unreliable vacuum tubes, leading to smaller, faster, and cheaper microprocessors. The integration of silicon chips paved the "
                    "way for personal computing, popularized by companies like IBM, Apple, and Microsoft. The launch of the internet and the "
                    "creation of the World Wide Web by Tim Berners-Lee connected billions of people worldwide. Today, computing has entered "
                    "the era of cloud networks, quantum processing, and ubiquitous mobile computing, altering communication, commerce, and knowledge."
                )
            }
        ]

        for doc_data in documents:
            title = doc_data["title"]
            if not CorpusDocument.objects.filter(title=title).exists():
                CorpusDocument.objects.create(
                    title=title,
                    content=doc_data["content"]
                )
                self.stdout.write(self.style.SUCCESS(f"Seeded reference document: '{title}'"))
            else:
                self.stdout.write(self.style.WARNING(f"Reference document '{title}' already exists."))

        self.stdout.write(self.style.SUCCESS("Database seeding completed successfully!"))
