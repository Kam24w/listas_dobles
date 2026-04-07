from web_app import create_app


app = create_app()


if __name__ == "__main__":
    print("\n  Text Editor con Lista Doblemente Enlazada")
    print("  Abre tu navegador en:  http://127.0.0.1:5000\n")
    app.run(debug=True)
