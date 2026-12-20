from setuptools import setup, find_packages
with open("req.txt") as f:
    requir = f.read().splitlines()
    
setup(
    name="MedTech",
    author="Tamaterkun",
    author_email="abhimanyu17panda@gmail.com",
    packages=find_packages(),
    install_requires=requir
)