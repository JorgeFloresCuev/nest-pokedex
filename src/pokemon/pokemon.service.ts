import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreatePokemonDto } from './dto/create-pokemon.dto';
import { UpdatePokemonDto } from './dto/update-pokemon.dto';
import { Pokemon } from './entities/pokemon.entity';
import { isValidObjectId, Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class PokemonService {

  constructor(
    @InjectModel(Pokemon.name)
    private readonly pokemonModel: Model<Pokemon>
  ){}

 async create(createPokemonDto: CreatePokemonDto) {
    createPokemonDto.name = createPokemonDto.name.toLowerCase()
    try {
      let pokemon = await this.pokemonModel.create(createPokemonDto)
      return pokemon
    } catch (error: unknown) {
      if(typeof error === 'object' && error !== null && 'code' in error){
        const mongoError = error as {code: number; keyValue?: Record<string, any>}
        return this.handleExceptions(mongoError)
      }
      throw new InternalServerErrorException('Check server logs')
    }
    
  }

  findAll() {
    return `This action returns all pokemon`;
  }

  async findOne(id: string) {
  
     let pokemon: Pokemon | null = null;
    
     //Busqueda por no
     if(!isNaN(+id)){
       pokemon = await this.pokemonModel.findOne({no: +id})
     }

     //Busqueda por MongoID
     if(isValidObjectId(id)){
       pokemon = await this.pokemonModel.findById(id)
     }

     if(!pokemon){
       pokemon = await this.pokemonModel.findOne({ name: id.toLowerCase() })
     }


     if(!pokemon){
       throw new NotFoundException('El pokemon no se encontro')
     }

     return pokemon
     
  }

  async update(id: string, updatePokemonDto: UpdatePokemonDto) {

  const pokemon = await this.findOne(id)
   
   try {
   if(updatePokemonDto.name){
    updatePokemonDto.name = updatePokemonDto.name.toLocaleLowerCase()
    await pokemon.updateOne(updatePokemonDto)
    return {...pokemon.toJSON(), ... updatePokemonDto}
   }
   } catch (error: unknown) {
      if(typeof error === 'object' && error !== null && 'code' in error){
        const mongoError = error as {code: number, keyValue: Record<string, any>}
        return this.handleExceptions(mongoError)
      }
   }

   return pokemon;

  }

  async remove(id: string) {
    const { deletedCount } = await this.pokemonModel.deleteOne({_id: id})
    if(deletedCount === 0){
      throw new BadRequestException(`Pokemon with id ${id} is not found`)
    }

    return;
    
    // const result = await this.pokemonModel.findByIdAndDelete(id)
    // return result;

    // if(pokemon){
    //  await pokemon.deleteOne()
    // }
    
  }

  private handleExceptions(error: any){
    if(error.code === 11000){
      throw new BadRequestException(`Pokemon already exists in db with ${JSON.stringify(error.keyValue)}`)
    }
    console.log(error);
    throw new InternalServerErrorException(`Cant create Pokemon - check server logs`)
  }

}
