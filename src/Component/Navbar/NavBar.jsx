import { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '@/Styles/navBar.css';
import DataContext from '@/Context/DataContext';
import { exit } from '@/Functions/FirebaseFunctions';
import { IoHomeOutline } from "react-icons/io5";


export default function Navbar({ }) {
    const navigate = useNavigate()

    const { login, setLogin, setUser, user, isReady } = useContext(DataContext)
    const [menuOpen, setMenuOpen] = useState(false);

    const toggleMenu = () => {
        setMenuOpen(!menuOpen);
    }

    const closeMenu = () => {
        setMenuOpen(false);
    }

    const logOuth = async () => {
        await exit()
        navigate('/')
        setLogin(false)
        setUser(null)
        document.body.classList.remove('scroll-lock');
        setMenuOpen(false);
    }

    useEffect(() => {
        if (menuOpen) {
            document.body.classList.add('scroll-lock');
        } else {
            document.body.classList.remove('scroll-lock');
        }
    }, [menuOpen]);

    const nawText = () => {

        if (!user) {
            return "Зареждане..."
        }

        if (user.cashier) {
            return "Касиер"
        } else if (user.housMenager) {
            return 'Домоуправител'
        } else {

            return `Апартамент: ${user.user}`
        }
    }

    const goTo = (destination) => {
        navigate(destination);
        setMenuOpen(false)
    }

    if (login && !user) {

        return (
            <nav className={'header__nav'}>

                <p>Зареждане...</p>
            </nav>
        );
    }

    return (


        <nav className={login ? 'header__nav' : 'invisible'}>

            <main className={`header__menu ${menuOpen ? 'header__menu-open' : ''}`}>

                <Link to='/' onClick={closeMenu} className='homeIcon' >
                    <IoHomeOutline />
                </Link>
                <button className='header__item' onClick={ ()=>goTo('/apartments')} >Апартаменти</button>
                <button className='header__item' onClick={ ()=>goTo('/month-tax')} >Отчитане</button>
                <button className='header__item' onClick={ ()=>goTo('/my-apartment')} >Моят ап.</button>
                <button className='header__item' onClick={ ()=>goTo('/expenses')} >Разходи</button>
                <button className='header__item' onClick={() => goTo('/game')} >Игра</button>
                <button className='header__item' onClick={() => goTo('/discussions')} >Дискусии</button>
                <button className='header__item' onClick={logOuth} >Изход</button>
            </main>

            <button className="header__burger" onClick={toggleMenu}>
                ☰
            </button>

            {login && user &&
                <p>{nawText()}</p>
            }
        </nav>
    );
}